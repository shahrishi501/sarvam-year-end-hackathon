import { businessResponse, categoryOptions } from "../business/categories.js";
import createHttpError from "http-errors";
import { prisma } from "../../config/prisma.config.js";
import { Prisma } from "../../generated/prisma/client.js";
import type { OnboardInput } from "./onboard.schema.js";

export class OnboardService {
  async createBusiness(ownerId: string, input: OnboardInput) {
    try {
      const business = await prisma.$transaction((tx) =>
        tx.business.create({
          include: { categories: categoryOptions },
          data: {
            ownerId,
            name: input.name,
            businessType: input.businessType,
            description: input.description,
            city: input.city,
            state: input.state,
            pincode: input.pincode,
            categories: { create: input.categories.map((name) => ({ name })) },
            estimatedSkus: input.estimatedSkus,
            spokenLanguage: input.spokenLanguage,
            catalogLanguage: input.catalogLanguage,
          },
        }),
      );
      
      // return businessResponse(business);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw createHttpError(409, "Business already exists for this user");
      }
      throw error;
    }
  }
}
