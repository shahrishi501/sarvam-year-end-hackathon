import { Router } from "express";
import { sarvamClient } from "../../config/sarvam.config.js";
import { SarvamProvider } from "../../sarvam/sarvam.provider.js";
import { requireAuth } from "../../middleware/authenticate.js";
import { requireBusiness } from "../../middleware/require-business.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { asyncWrapper } from "../../utils/async-wrapper.js";
import { TransactionsService } from "./transactions.service.js";
import { TransactionsController } from "./transactions.controller.js";
import * as schemas from "./transactions.schema.js";

const router = Router();
const service = new TransactionsService(new SarvamProvider(sarvamClient));
const controller = new TransactionsController(service);
router.use(requireAuth, requireBusiness);
router.post(
  "/drafts",
  validate(schemas.createValidation),
  asyncWrapper(controller.createDrafts),
);
router.get("/drafts", asyncWrapper(controller.listDrafts));
router.post(
  "/drafts/:draftId/update",
  validate(schemas.voiceValidation),
  asyncWrapper(controller.voiceUpdate),
);
router.patch(
  "/drafts/:draftId",
  validate(schemas.draftValidation),
  asyncWrapper(controller.correctDraft),
);
router.post(
  "/drafts/:draftId/approve",
  validate(schemas.actionValidation),
  asyncWrapper(controller.approve),
);
router.post(
  "/drafts/:draftId/discard",
  validate(schemas.actionValidation),
  asyncWrapper(controller.discard),
);
router.get(
  "/summary",
  validate(schemas.listValidation),
  asyncWrapper(controller.summary),
);
router.get(
  "/",
  validate(schemas.listValidation),
  asyncWrapper(controller.list),
);
router.patch(
  "/:transactionId",
  validate(schemas.transactionValidation),
  asyncWrapper(controller.correct),
);
export default router;
