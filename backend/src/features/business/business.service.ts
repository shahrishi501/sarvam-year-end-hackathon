import createHttpError from "http-errors";
import { prisma } from "../../config/prisma.config.js";
import type { UpdateBusinessInput } from "./business.schema.js";
import {
  businessResponse,
  categoryOptions,
  categorySelect,
  lockBusiness,
} from "./categories.js";

export class BusinessService {
  async getOwnedBusiness(ownerId: string) {
    const business = await prisma.business.findUnique({
      where: { ownerId },
      include: { categories: categoryOptions },
    });
    if (!business)
      throw createHttpError(403, "Complete business onboarding first");
    return businessResponse(business);
  }

  async renameCategory(
    ownerId: string,
    businessId: string,
    categoryId: string,
    name: string,
  ) {
    return prisma.$transaction(async (tx) => {
      if ((await lockBusiness(tx, businessId)) !== ownerId)
        throw createHttpError(404, "Business not found");
      return tx.category.update({
        where: { id: categoryId, businessId },
        data: { name },
        select: categorySelect,
      });
    });
  }

  async updateBusiness(
    ownerId: string,
    businessId: string,
    input: UpdateBusinessInput,
  ) {
    const { categories, ...fields } = input;
    return prisma.$transaction(async (tx) => {
      if ((await lockBusiness(tx, businessId)) !== ownerId)
        throw createHttpError(404, "Business not found");
      if (categories) {
        const current = await tx.category.findMany({
          where: { businessId },
          select: categorySelect,
        });
        const wanted = new Set(categories.map((name) => name.toLowerCase()));
        const existing = new Set(current.map((c) => c.name.toLowerCase()));
        const removed = current
          .filter((c) => !wanted.has(c.name.toLowerCase()))
          .map((c) => c.id);
        if (removed.length) {
          // Restrictive composite foreign keys reject referenced removals (409).
          await tx.category.deleteMany({
            where: { businessId, id: { in: removed } },
          });
        }
        const additions = categories.filter(
          (name) => !existing.has(name.toLowerCase()),
        );
        if (additions.length)
          await tx.category.createMany({
            data: additions.map((name) => ({ businessId, name })),
          });
      }
      const business = await tx.business.update({
        where: { id: businessId, ownerId },
        data: fields,
        include: { categories: categoryOptions },
      });
      return businessResponse(business);
    });
  }
}
