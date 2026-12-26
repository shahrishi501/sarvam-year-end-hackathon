import type { RequestHandler } from "express";
import createHttpError from "http-errors";
import { BusinessService } from "../features/business/business.service.js";

export function createRequireBusiness(
  businessService: BusinessService,
): RequestHandler {
  return async (req, _res, next) => {
    if (!req.user) throw createHttpError(401, "Unauthorized");

    const businessId = req.params.businessId;
    if (Array.isArray(businessId))
      throw createHttpError(400, "Invalid business ID");

    req.business = await businessService.getOwnedBusiness(
      req.user.id,
      businessId,
    );
    next();
  };
}

// Existing catalog routes continue resolving a business from the session owner.
export const requireBusiness = createRequireBusiness(new BusinessService());
