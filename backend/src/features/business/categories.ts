import type { Prisma } from "../../generated/prisma/client.js";
import createHttpError from "http-errors";

export const categorySelect = { id: true, name: true } as const;
export const categoryOptions = {
  select: categorySelect,
  orderBy: { id: "asc" },
} as const;
export type CategoryOption = { id: string; name: string };

export function businessResponse<T extends { categories: CategoryOption[] }>(
  record: T,
) {
  const { categories, ...business } = record;
  return {
    ...business,
    categories: categories.map((c) => c.name),
    categoryOptions: categories,
  };
}

// Category writers and catalog commits serialize per business, never across an AI call.
export async function lockBusiness(
  tx: Prisma.TransactionClient,
  businessId: string,
) {
  const rows = await tx.$queryRaw<
    { ownerId: string }[]
  >`SELECT "ownerId" FROM businesses WHERE id = ${businessId} FOR UPDATE`;
  if (!rows[0]) throw createHttpError(404, "Business not found");
  return rows[0].ownerId;
}
