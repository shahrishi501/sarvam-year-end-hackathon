import createHttpError from "http-errors";
import { prisma } from "../../config/prisma.config.js";
import {
  Prisma,
  type Business,
  type Transaction,
  type TransactionDraft,
} from "../../generated/prisma/client.js";
import type { LLMProvider } from "../../sarvam/llm.provider.js";
import {
  TRANSACTION_EXTRACTION_PROMPT,
  TRANSACTION_UPDATE_PROMPT,
} from "./transactions.prompt.js";
import {
  batch,
  batchOutput,
  complete,
  extracted,
  updateOutput,
  type Correction,
  type Entry,
  type Filters,
} from "./transactions.schema.js";

const limit = 3;
type Owner = Pick<Business, "id" | "timezone">;
function context({ timezone }: Owner) {
  return {
    timezone,
    currentDate: new Intl.DateTimeFormat("sv-SE", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date()),
  };
}
function calendarDate(value: string) {
  return new Date(value + "T00:00:00.000Z");
}
function serialize(row: TransactionDraft | Transaction) {
  return {
    ...row,
    amount: row.amount?.toFixed(2) ?? null,
    transactionDate: row.transactionDate?.toISOString().slice(0, 10) ?? null,
  };
}
function values(row: TransactionDraft | Transaction) {
  return {
    name: row.name,
    type: row.type,
    amount: row.amount?.toNumber() ?? null,
    category: row.category,
    description: row.description,
    transactionDate: row.transactionDate?.toISOString().slice(0, 10) ?? null,
  };
}
function review(row: TransactionDraft) {
  const entry = values(row);
  const missingFields = Object.entries(entry)
    .filter(([key, value]) => key !== "description" && value === null)
    .map(([key]) => key);
  return {
    draft: serialize(row),
    missingFields,
    canApprove: row.status === "PENDING" && complete.safeParse(entry).success,
    canVoiceUpdate: row.status === "PENDING" && row.revisionCount < limit,
    remainingRevisions: limit - row.revisionCount,
  };
}
function where(businessId: string, { from, to, type, category }: Filters) {
  return {
    businessId,
    type,
    category,
    transactionDate: {
      gte: from ? calendarDate(from) : undefined,
      lte: to ? calendarDate(to) : undefined,
    },
  };
}
function changes(row: TransactionDraft | Transaction, patch: Partial<Entry>) {
  const before = values(row);
  const { name, type, category, description, amount, transactionDate } = patch;
  const data = {
    name: name ?? undefined,
    type: type ?? undefined,
    category: category ?? undefined,
    description,
    amount: amount ?? undefined,
    transactionDate: transactionDate
      ? calendarDate(transactionDate)
      : undefined,
  };
  const keys: (keyof Entry)[] = [
    "name",
    "type",
    "category",
    "description",
    "amount",
    "transactionDate",
  ];
  if (
    !keys.some((key) => patch[key] !== undefined && patch[key] !== before[key])
  )
    throw createHttpError(422, "No meaningful changes found");
  return data;
}
function conflict() {
  return createHttpError(409, "Record changed. Refresh and retry.");
}
function pendingWhere(
  draft: TransactionDraft,
): Prisma.TransactionDraftWhereInput {
  return {
    id: draft.id,
    businessId: draft.businessId,
    status: "PENDING",
    version: draft.version,
    revisionCount: draft.revisionCount,
  };
}
export class TransactionsService {
  constructor(private readonly llm: LLMProvider) {}

  async createDrafts(owner: Owner, transcript: string) {
    const response = await this.llm.generateStructured({
      systemPrompt: TRANSACTION_EXTRACTION_PROMPT,
      userPrompt: JSON.stringify({ ...context(owner), transcript }),
      schemaName: "transaction_extraction",
      schema: batchOutput,
    });
    const result = batch.safeParse(response);
    if (
      !result.success ||
      result.data.transactions.some(
        (entry) =>
          !entry.name && !entry.type && !entry.amount && !entry.category,
      )
    )
      throw createHttpError(422, "Invalid or empty transaction extraction");
    const drafts = await prisma.$transaction(
      result.data.transactions.map((entry) =>
        prisma.transactionDraft.create({
          data: {
            ...entry,
            businessId: owner.id,
            transactionDate: entry.transactionDate
              ? calendarDate(entry.transactionDate)
              : null,
          },
        }),
      ),
    );
    return drafts.map(review);
  }

  async listDrafts(businessId: string) {
    const drafts = await prisma.transactionDraft.findMany({
      where: { businessId, status: "PENDING" },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    return drafts.map(review);
  }

  private async pending(businessId: string, id: string, version?: number) {
    const draft = await prisma.transactionDraft.findUnique({
      where: { id, businessId },
    });
    if (!draft) throw createHttpError(404, "Transaction draft not found");
    if (draft.status !== "PENDING")
      throw createHttpError(409, "Draft is not pending");
    if (version !== undefined && version !== draft.version) throw conflict();
    return draft;
  }

  async voiceUpdate(
    owner: Owner,
    id: string,
    transcript: string,
    version?: number,
  ) {
    const draft = await this.pending(owner.id, id, version);
    if (draft.revisionCount >= limit)
      throw createHttpError(
        409,
        "Voice revision limit reached. Edit manually.",
      );
    const response = await this.llm.generateStructured({
      systemPrompt: TRANSACTION_UPDATE_PROMPT,
      userPrompt: JSON.stringify({
        ...context(owner),
        existingDraft: values(draft),
        transcript,
      }),
      schemaName: "transaction_update",
      schema: updateOutput,
    });
    const result = extracted.safeParse(response);
    if (!result.success)
      throw createHttpError(422, "Invalid transaction correction");
    const patch = result.data;
    return this.saveDraft(
      draft,
      {
        name: patch.name ?? undefined,
        type: patch.type ?? undefined,
        category: patch.category ?? undefined,
        amount: patch.amount ?? undefined,
        description: patch.description ?? undefined,
        transactionDate: patch.transactionDate ?? undefined,
      },
      true,
    );
  }

  async correctDraft(
    businessId: string,
    id: string,
    { version, ...patch }: Correction,
  ) {
    return this.saveDraft(
      await this.pending(businessId, id, version),
      patch,
      false,
    );
  }

  private async saveDraft(
    draft: TransactionDraft,
    patch: Partial<Entry>,
    voice: boolean,
  ) {
    const [row] = await prisma.transactionDraft.updateManyAndReturn({
      where: {
        ...pendingWhere(draft),
        revisionCount: {
          equals: draft.revisionCount,
          lt: voice ? limit : undefined,
        },
      },
      data: {
        ...changes(draft, patch),
        version: { increment: 1 },
        revisionCount: voice ? { increment: 1 } : undefined,
      },
    });
    if (!row) throw conflict();
    return review(row);
  }

  async approve(businessId: string, id: string, version?: number) {
    const draft = await this.pending(businessId, id, version);
    const result = complete.safeParse(values(draft));
    if (!result.success)
      throw createHttpError(422, "Incomplete or invalid transaction");
    const entry = result.data;
    return prisma.$transaction(async (tx) => {
      const record = await tx.transaction.create({
        data: {
          ...entry,
          businessId,
          transactionDate: calendarDate(entry.transactionDate),
        },
      });
      // A losing writer rolls back its new record along with this conditional link.
      const updated = await tx.transactionDraft.updateMany({
        where: pendingWhere(draft),
        data: {
          status: "APPROVED",
          transactionId: record.id,
          version: { increment: 1 },
        },
      });
      if (updated.count !== 1) throw conflict();
      return serialize(record);
    });
  }

  async discard(businessId: string, id: string, version?: number) {
    const draft = await this.pending(businessId, id, version);
    const [row] = await prisma.transactionDraft.updateManyAndReturn({
      where: pendingWhere(draft),
      data: { status: "DISCARDED", version: { increment: 1 } },
    });
    if (!row) throw conflict();
    return serialize(row);
  }

  async list(businessId: string, filters: Filters) {
    const rows = await prisma.transaction.findMany({
      where: where(businessId, filters),
      orderBy: [
        { transactionDate: "desc" },
        { createdAt: "desc" },
        { id: "desc" },
      ],
    });
    return rows.map(serialize);
  }

  async correct(
    businessId: string,
    id: string,
    { version, ...patch }: Correction,
  ) {
    const record = await prisma.transaction.findUnique({
      where: { businessId, id },
    });
    if (!record) throw createHttpError(404, "Transaction not found");
    if (record.version !== version) throw conflict();
    const [row] = await prisma.transaction.updateManyAndReturn({
      where: { businessId, id, version },
      data: { ...changes(record, patch), version: { increment: 1 } },
    });
    if (!row) throw conflict();
    return serialize(row);
  }

  async summary(businessId: string, filters: Filters) {
    const groups = await prisma.transaction.groupBy({
      by: ["type"],
      where: where(businessId, filters),
      _sum: { amount: true },
    });
    const income =
      groups.find((g) => g.type === "INCOME")?._sum.amount ??
      new Prisma.Decimal(0);
    const expenses =
      groups.find((g) => g.type === "EXPENSE")?._sum.amount ??
      new Prisma.Decimal(0);
    return {
      totalIncome: income.toFixed(2),
      totalExpenses: expenses.toFixed(2),
      netCashFlow: income.minus(expenses).toFixed(2),
    };
  }
}
