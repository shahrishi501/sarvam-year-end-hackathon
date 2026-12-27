import type { Request, Response } from "express";
import createHttpError from "http-errors";
import type { ValidatedLocals } from "../../middleware/validate.middleware.js";
import { sendSuccess } from "../../utils/api-response.js";
import type { onboardValidation } from "./onboard.schema.js";
import type { OnboardService } from "./onboard.service.js";

export class OnboardController {
  constructor(private readonly onboardService: OnboardService) { }

  createBusiness = async (
    req: Request,
    res: Response<unknown, ValidatedLocals<typeof onboardValidation>>,
  ): Promise<void> => {
    if (!req.user) throw createHttpError(401, "Unauthorized");

    const business = await this.onboardService.createBusiness(
      req.user.id,
      res.locals.validated.body,
    );

    sendSuccess(res, 201, "Business created successfully", business);
  };
}
