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
        businesses: {
          select: {
            id: true,
            name: true,
            categories: true,
            _count: { select: { products: true } },
          },
        },
      },
    });

    if (!result) throw createHttpError(404, "User not found");

    const { businesses, ...user } = result;

    return {
      user,
      isOnboarded: businesses !== null,
      business: businesses
        ? {
            id: businesses.id,
            name: businesses.name,
            categories: businesses.categories,
          }
        : null,
      productCount: businesses?._count.products ?? 0,
    };
  }
}
