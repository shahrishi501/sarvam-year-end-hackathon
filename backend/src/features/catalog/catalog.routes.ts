import { Router } from "express";
import { SarvamProvider } from "../../sarvam/sarvam.provider.js";
import { CatalogService } from "./catalog.service.js";
import { CatalogController } from "./catalog.controller.js";
import { validate } from "../../middleware/validate.middleware.js";
import { requireAuth } from "../../middleware/authenticate.js";
import { requireBusiness } from "../../middleware/require-business.middleware.js";
import { createDraftValidation } from "./catalog.schema.js";
import { asyncWrapper } from "../../utils/async-wrapper.js";
import { env } from "../../config/env.config.js";

const router = Router();

const llmProvider = new SarvamProvider(env.SARVAM_API_KEY);

const draftService = new CatalogService(llmProvider);

const catalogController = new CatalogController(draftService);

router.post(
  "/drafts",
  requireAuth,
  validate(createDraftValidation),
  requireBusiness,
  asyncWrapper(catalogController.createDraft),
);




export default router;
