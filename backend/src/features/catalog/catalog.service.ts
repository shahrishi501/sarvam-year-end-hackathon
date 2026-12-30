import {
  categoryOptions,
  categorySelect,
  lockBusiness,
  type CategoryOption,
} from "../business/categories.js";
import type { LLMProvider } from "../../sarvam/llm.provider.js";
import {
  PRODUCT_EXTRACTION_PROMPT,
  PRODUCT_UPDATE_PROMPT,
} from "./catalog.prompt.js";
import {
  productExtractionSchema,
  productOutputSchema,
  productUpdateOutputSchema,
  productUpdatePatchSchema,
} from "./catalog.schema.js";
import { prisma } from "../../config/prisma.config.js";
import type { Prisma, ProductDraft } from "../../generated/prisma/client.js";
import createHttpError from "http-errors";
import { env } from "../../config/env.config.js";

const includeCategory = { category: { select: categorySelect } } as const;
type DraftWithCategory = ProductDraft & { category: CategoryOption | null };

function verifyCategory(
  id: string | null | undefined,
  categories: CategoryOption[],
) {
  if (id != null && !categories.some((c) => c.id === id))
    throw createHttpError(422, "Unsupported product category");
}

async function verifySnapshot(
  tx: Prisma.TransactionClient,
  businessId: string,
  previous: CategoryOption[],
) {
  await lockBusiness(tx, businessId);
  const current = await tx.category.findMany({
    where: { businessId },
    ...categoryOptions,
  });
  if (
    current.length !== previous.length ||
    current.some(
      (c, i) => c.id !== previous[i]?.id || c.name !== previous[i]?.name,
    )
  )
    throw createHttpError(
      409,
      "Business categories changed during extraction. Please retry.",
    );
}
function missingRequiredFields(draft: DraftWithCategory) {
  const missingFields: ("name" | "price" | "stock" | "category")[] = [];

  if (!draft.name?.trim()) missingFields.push("name");
  if (draft.price === null || draft.price.isNegative())
    missingFields.push("price");
  if (
    draft.stock === null ||
    !Number.isInteger(draft.stock) ||
    draft.stock < 0
  ) {
    missingFields.push("stock");
  }
  if (!draft.categoryId || draft.category?.id !== draft.categoryId) {
    missingFields.push("category");
  }

  return missingFields;
}

function draftUpdateResult(draft: DraftWithCategory) {
  const missingFields = missingRequiredFields(draft);
  const remainingRevisions = Math.max(
    0,
    env.MAX_REVISIONS - draft.revisionCount,
  );

  return {
    draft,
    missingFields,
    canApprove: draft.status === "PENDING" && missingFields.length === 0,
    canVoiceUpdate: draft.status === "PENDING" && remainingRevisions > 0,
    remainingRevisions,
  };
}

export class CatalogService {
  constructor(private readonly llm: LLMProvider) { }

  async createDraft(transcript: string, businessId: string) {
    const categories = await this.getBusinessCategories(businessId);

    const result = await this.llm.generateStructured({
      systemPrompt: PRODUCT_EXTRACTION_PROMPT,
      userPrompt: JSON.stringify({
        transcript,
        availableCategories: categories,
      }),
      schemaName: "product_extraction",
      schema: productOutputSchema,
    });
    const parsed = productExtractionSchema.safeParse(result);
    if (!parsed.success)
      throw createHttpError(422, "Invalid product extraction");
    const { name, price, stock, categoryId } = parsed.data;
    verifyCategory(categoryId, categories);
    return prisma.$transaction(async (tx) => {
      await verifySnapshot(tx, businessId, categories);
      return tx.productDraft.create({
        data: {
          businessId,
          name,
          price,
          stock,
          categoryId: name ? categoryId : null,
          status: "PENDING",
          revisionCount: 0,
        },
        include: includeCategory,
      });
    });
  }

  async approveDraft(draftId: string, businessId: string) {
    const draft = await this.getPendingDraft(draftId, businessId);
    const { name, price, stock, categoryId } = draft;

    if (
      name === null ||
      price === null ||
      stock === null ||
      categoryId === null ||
      missingRequiredFields(draft).length > 0
    ) {
      throw createHttpError(422, "Incomplete or invalid product details");
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.productDraft.updateMany({
        where: {
          id: draftId,
          businessId,
          status: "PENDING",
          revisionCount: draft.revisionCount,
          updatedAt: draft.updatedAt,
          categoryId,
          category: { is: { id: categoryId, businessId } },
        },
        data: { status: "APPROVED" },
      });

      if (updated.count !== 1) {
        throw createHttpError(409, "Draft or business categories have changed");
      }

      // Connect the confirmed product back to the approved draft in the same transaction.
      return tx.product.create({
        include: includeCategory,
        data: {
          businessId,
          name,
          description: draft.description,
          imageUrl: draft.imageUrl,
          price,
          stock,
          categoryId,
          draft: { connect: { id: draftId } },
        },
      });
    });
  }

  async discardDraft(draftId: string, businessId: string) {
    const draft = await this.getPendingDraft(draftId, businessId);

    const [discarded] = await prisma.productDraft.updateManyAndReturn({
      where: {
        id: draftId,
        businessId,
        status: "PENDING",
        revisionCount: draft.revisionCount,
        updatedAt: draft.updatedAt,
      },
      data: { status: "DISCARDED" },
      include: includeCategory,
    });

    if (!discarded)
      throw createHttpError(409, "Draft has already been modified");

    return discarded;
  }

  async updateDraft(draftId: string, businessId: string, transcript: string) {
    const draft = await this.getPendingDraft(draftId, businessId);

    if (draft.revisionCount >= env.MAX_REVISIONS) {
      throw createHttpError(409, "Maximum draft revision count reached");
    }

    const categories = await this.getBusinessCategories(businessId);

    // External AI call is outside any database transaction.
    const result = await this.llm.generateStructured({
      systemPrompt: PRODUCT_UPDATE_PROMPT,
      userPrompt: JSON.stringify({
        existingDraft: {
          name: draft.name,
          description: draft.description,
          price: draft.price?.toString() ?? null,
          stock: draft.stock,
          category: draft.category,
          categoryId: draft.categoryId,
        },
        availableCategories: categories,
        transcript,
      }),
      schemaName: "product_update",
      schema: productUpdateOutputSchema,
    });

    const parsed = productUpdatePatchSchema.safeParse(result);
    if (!parsed.success)
      throw createHttpError(422, "Invalid product update extraction");

    const patch = parsed.data;
    verifyCategory(patch.categoryId, categories);
    const renamed = patch.name != null && patch.name !== draft.name;
    // Sparse responses may omit categoryId. Strict JSON uses an explicit action.
    const action =
      patch.categoryAction ??
      (patch.categoryId === undefined
        ? "keep"
        : patch.categoryId === null
          ? "clear"
          : "set");
    if (
      (action === "set") !== (patch.categoryId != null) ||
      (action === "clear" && patch.categoryId !== null) ||
      (renamed && action === "keep")
    ) {
      throw createHttpError(
        422,
        "Invalid category decision for product update",
      );
    }
    if (action === "set" && !(patch.name ?? draft.name)?.trim())
      throw createHttpError(
        422,
        "A product name is required before classification",
      );
    const changes: Prisma.ProductDraftUncheckedUpdateManyInput = {};
    if (action !== "keep" && patch.categoryId !== draft.categoryId)
      changes.categoryId = patch.categoryId ?? null;

    if (patch.name != null && patch.name !== draft.name)
      changes.name = patch.name;
    if (patch.description != null && patch.description !== draft.description) {
      changes.description = patch.description;
    }
    if (patch.price != null && !draft.price?.equals(patch.price))
      changes.price = patch.price;
    if (patch.stock != null && patch.stock !== draft.stock)
      changes.stock = patch.stock;

    if (Object.keys(changes).length === 0) {
      throw createHttpError(422, "No meaningful product changes found");
    }

    return prisma.$transaction(async (tx) => {
      await verifySnapshot(tx, businessId, categories);
      const [updated] = await tx.productDraft.updateManyAndReturn({
        include: includeCategory,
        where: {
          id: draftId,
          businessId,
          status: "PENDING",
          revisionCount: { equals: draft.revisionCount, lt: env.MAX_REVISIONS },
          updatedAt: draft.updatedAt,
        },
        data: { ...changes, revisionCount: { increment: 1 } },
      });

      if (!updated) {
        throw createHttpError(
          409,
          "Draft or business categories have changed; retry with the latest draft",
        );
      }

      return draftUpdateResult(updated);
    });
  }

  async listDrafts(businessId: string) {
    return prisma.productDraft.findMany({
      where: { businessId, status: "PENDING" },
      include: includeCategory,
      orderBy: { createdAt: "desc" },
    });
  }

  async listProducts(businessId: string) {
    return prisma.product.findMany({
      where: { businessId, status: { not: "ARCHIVED" } },
      include: includeCategory,
      orderBy: { createdAt: "desc" },
    });
  }

  async deleteProduct(productId: string, businessId: string) {
    const [deleted] = await prisma.product.updateManyAndReturn({
      where: {
        id: productId,
        businessId,
        status: { not: "ARCHIVED" },
      },
      data: {
        status: "ARCHIVED",
      },
    });

    if (!deleted) {
      throw createHttpError(404, "Product not found or already archived");
    }

    return deleted;
  }
  private async getPendingDraft(draftId: string, businessId: string) {
    const draft = await prisma.productDraft.findUnique({
      where: { id: draftId, businessId },
      include: includeCategory,
    });

    if (!draft) throw createHttpError(404, "Draft not found");
    if (draft.status !== "PENDING")
      throw createHttpError(409, "Draft is not pending");

    return draft;
  }

  private async getBusinessCategories(businessId: string) {
    return prisma.category.findMany({
      where: { businessId },
      ...categoryOptions,
    });
  }
}
