import { Router } from "express";
import { SarvamProvider } from "../../sarvam/sarvam.provider.js";
import { CatalogService } from "./catalog.service.js";
import { CatalogController } from "./catalog.controller.js";
import { validate } from "../../middleware/validate.middleware.js";
import { requireAuth } from "../../middleware/authenticate.js";
import { requireBusiness } from "../../middleware/require-business.middleware.js";
import {
  approveDraftValidation,
  createDraftValidation,
  deleteProductValidation,
  discardDraftValidation,
  updateDraftValidation,
} from "./catalog.schema.js";
import { asyncWrapper } from "../../utils/async-wrapper.js";
import { sarvamClient } from "../../config/sarvam.config.js";

const router = Router();

const llmProvider = new SarvamProvider(sarvamClient);

const draftService = new CatalogService(llmProvider);

const catalogController = new CatalogController(draftService);

router.post(
  "/drafts",
  requireAuth,
  validate(createDraftValidation),
  requireBusiness,
  asyncWrapper(catalogController.createDraft),
);

router.post(
  "/drafts/approve/:draftId",
  requireAuth,
  validate(approveDraftValidation),
  requireBusiness,
  asyncWrapper(catalogController.approveDraft),
);

router.post(
  "/drafts/:draftId/discard",
  requireAuth,
  validate(discardDraftValidation),
  requireBusiness,
  asyncWrapper(catalogController.discardDraft),
);

router.patch(
  "/drafts/:draftId",
  requireAuth,
  validate(updateDraftValidation),
  requireBusiness,
  asyncWrapper(catalogController.updateDraft),
);

router.get(
  "/drafts",
  requireAuth,
  requireBusiness,
  asyncWrapper(catalogController.listDrafts),
);

router.get(
  "/products",
  requireAuth,
  requireBusiness,
  asyncWrapper(catalogController.listProducts),
);

router.delete("/products/:productId", requireAuth, validate(deleteProductValidation), requireBusiness, asyncWrapper(catalogController.deleteProduct));

export default router;
