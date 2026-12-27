import { categoryOptions } from "../business/categories.js";
import createHttpError from "http-errors";
import { prisma } from "../../config/prisma.config.js";

export class UserService {
  async getMe(userId: string) {
    const result = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        business: {
          select: {
            id: true,
            name: true,
            categories: categoryOptions,
            _count: { select: { products: true } },
          },
        },
      },
    });

    if (!result) throw createHttpError(404, "User not found");

    const { business, ...user } = result;

    return {
      user,
      isOnboarded: business !== null,
      business: business
        ? {
            id: business.id,
            name: business.name,
            categories: business.categories.map((c) => c.name),
            categoryOptions: business.categories,
          }
        : null,
      productCount: business?._count.products ?? 0,
    };
  }
}
