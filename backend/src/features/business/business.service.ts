import createHttpError from "http-errors";
import { prisma } from "../../config/prisma.config.js";
import type { UpdateBusinessInput } from "./business.schema.js";

export class BusinessService {
  async getOwnedBusiness(ownerId: string, businessId?: string) {
    const business = await prisma.business.findUnique({
      where: {
        ownerId,
        ...(businessId !== undefined ? { id: businessId } : {}),
      },
    });

    if (!business) {
      if (businessId !== undefined)
        throw createHttpError(404, "Business not found");
      throw createHttpError(403, "Complete business onboarding first");
    }

    return business;
  }

  async updateBusiness(
    ownerId: string,
    businessId: string,
    input: UpdateBusinessInput,
  ) {
    // Scope the write by ownership as well, even after the middleware lookup.
    return prisma.business.update({
      where: { id: businessId, ownerId },
      data: {
        name: input.name,
        businessType: input.businessType,
        description: input.description,
        city: input.city,
        state: input.state,
        pincode: input.pincode,
        categories: input.categories,
        estimatedSkus: input.estimatedSkus,
        spokenLanguage: input.spokenLanguage,
        catalogLanguage: input.catalogLanguage,
      },
    });
  }
}
