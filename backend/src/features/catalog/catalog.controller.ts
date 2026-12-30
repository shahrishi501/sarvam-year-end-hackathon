import type { CatalogService } from "./catalog.service.js";
import type { Request, Response } from "express";
import createHttpError from "http-errors";
import type { ValidatedLocals } from "../../middleware/validate.middleware.js";
import type {
  approveDraftValidation,
  createDraftValidation,
  discardDraftValidation,
  updateDraftValidation,
} from "./catalog.schema.js";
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
    );

    sendSuccess(res, 201, "Product draft created successfully", draft);
  };

  approveDraft = async (
    req: Request,
    res: Response<unknown, ValidatedLocals<typeof approveDraftValidation>>,
  ): Promise<void> => {
    if (!req.user) throw createHttpError(401, "Unauthorized");
    if (!req.business || req.business.ownerId !== req.user.id) {
      throw createHttpError(403, "Business access denied");
    }

    const { draftId } = res.locals.validated.params;
    const draft = await this.catalogService.approveDraft(
      draftId,
      req.business.id,
    );

    sendSuccess(res, 200, "Product draft approved successfully", draft);
  };

  discardDraft = async (
    req: Request,
    res: Response<unknown, ValidatedLocals<typeof discardDraftValidation>>,
  ): Promise<void> => {
    if (!req.user) throw createHttpError(401, "Unauthorized");
    if (!req.business || req.business.ownerId !== req.user.id) {
      throw createHttpError(403, "Business access denied");
    }

    const { draftId } = res.locals.validated.params;
    const draft = await this.catalogService.discardDraft(
      draftId,
      req.business.id,
    );
    sendSuccess(res, 200, "Product draft discarded successfully", draft);
  };

  updateDraft = async (
    req: Request,
    res: Response<unknown, ValidatedLocals<typeof updateDraftValidation>>,
  ): Promise<void> => {
    if (!req.user) throw createHttpError(401, "Unauthorized");
    if (!req.business || req.business.ownerId !== req.user.id) {
      throw createHttpError(403, "Business access denied");
    }

    const { draftId } = res.locals.validated.params;
    const { transcript } = res.locals.validated.body;
    const result = await this.catalogService.updateDraft(
      draftId,
      req.business.id,
      transcript,
    );
    sendSuccess(res, 200, "Product draft updated successfully", result);
  };

  listDrafts = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw createHttpError(401, "Unauthorized");
    if (!req.business || req.business.ownerId !== req.user.id)
      throw createHttpError(403, "Business access denied");
    sendSuccess(
      res,
      200,
      "Product drafts retrieved successfully",
      await this.catalogService.listDrafts(req.business.id),
    );
  };

  listProducts = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw createHttpError(401, "Unauthorized");
    if (!req.business || req.business.ownerId !== req.user.id) {
      throw createHttpError(403, "Business access denied");
    }

    const products = await this.catalogService.listProducts(req.business.id);
    sendSuccess(res, 200, "Products retrieved successfully", products);
  };

  deleteProduct = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw createHttpError(401, "Unauthorized");
    if (!req.business || req.business.ownerId !== req.user.id) {
      throw createHttpError(403, "Business access denied");
    }
    const { productId } = res.locals.validated.params;

    if (!productId) throw createHttpError(400, "Product ID is required");

    const product = await this.catalogService.deleteProduct(productId, req.business.id);

    sendSuccess(res, 200, "Product deleted successfully", product);
  }

}
