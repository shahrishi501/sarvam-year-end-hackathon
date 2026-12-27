import type { RequestHandler } from "express";
import createHttpError from "http-errors";
import { BusinessService } from "../features/business/business.service.js";

export function createRequireBusiness(
  businessService: BusinessService,
): RequestHandler {
  return async (req, _res, next) => {
    if (!req.user) throw createHttpError(401, "Unauthorized");

    req.business = await businessService.getOwnedBusiness(req.user.id);
    next();
  };
}

// All business-scoped routes resolve ownership from the authenticated user.
export const requireBusiness = createRequireBusiness(new BusinessService());
