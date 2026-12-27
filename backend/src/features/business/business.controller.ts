import type { Request, Response } from "express";
import createHttpError from "http-errors";
import type { ValidatedLocals } from "../../middleware/validate.middleware.js";
import { sendSuccess } from "../../utils/api-response.js";
import type {
  updateBusinessValidation,
  renameCategoryValidation,
} from "./business.schema.js";
import type { BusinessService } from "./business.service.js";

export class BusinessController {
  constructor(private readonly businessService: BusinessService) {}

  getBusiness = async (req: Request, res: Response): Promise<void> => {
    if (!req.business) throw createHttpError(404, "Business not found");

    // The ownership middleware has already loaded this business.
    sendSuccess(res, 200, "Business retrieved successfully", req.business);
  };

  renameCategory = async (
    req: Request,
    res: Response<unknown, ValidatedLocals<typeof renameCategoryValidation>>,
  ): Promise<void> => {
    if (!req.user) throw createHttpError(401, "Unauthorized");
    if (!req.business) throw createHttpError(404, "Business not found");
    const { params, body } = res.locals.validated;
    const category = await this.businessService.renameCategory(
      req.user.id,
      req.business.id,
      params.categoryId,
      body.name,
    );
    sendSuccess(res, 200, "Category renamed successfully", category);
  };

  updateBusiness = async (
    req: Request,
    res: Response<unknown, ValidatedLocals<typeof updateBusinessValidation>>,
  ): Promise<void> => {
    if (!req.user) throw createHttpError(401, "Unauthorized");
    if (!req.business) throw createHttpError(404, "Business not found");

    const business = await this.businessService.updateBusiness(
      req.user.id,
      req.business.id,
      res.locals.validated.body,
    );

    sendSuccess(res, 200, "Business updated successfully", business);
  };
}
