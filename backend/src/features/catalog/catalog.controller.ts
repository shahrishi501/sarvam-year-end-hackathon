import type { CatalogService } from "./catalog.service.js";
import type { Request, Response } from "express";
import createHttpError from "http-errors";
import type { ValidatedLocals } from "../../middleware/validate.middleware.js";
import type { createDraftValidation } from "./catalog.schema.js";
import { sendSuccess } from "../../utils/api-response.js";

export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  createDraft = async (
    req: Request,
    res: Response<unknown, ValidatedLocals<typeof createDraftValidation>>,
  ): Promise<void> => {
    if (!req.user) throw createHttpError(401, "Unauthorized");
    if (!req.business || req.business.ownerId !== req.user.id) {
      throw createHttpError(403, "Business access denied");
    }

    const { transcript } = res.locals.validated.body;
    const draft = await this.catalogService.createDraft(
      transcript,
      req.business.id,
      req.user.id,
    );

    sendSuccess(res, 201, "Product draft created successfully", draft);
  };
}
