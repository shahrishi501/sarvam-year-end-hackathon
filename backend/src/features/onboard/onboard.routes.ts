import { Router } from "express";
import { requireAuth } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.middleware.js";
import { asyncWrapper } from "../../utils/async-wrapper.js";
import { OnboardController } from "./onboard.controller.js";
import { onboardValidation } from "./onboard.schema.js";
import { OnboardService } from "./onboard.service.js";

const router = Router();

const onboardService = new OnboardService();
const onboardController = new OnboardController(onboardService);

router.post(
  "/",
  requireAuth,
  validate(onboardValidation),
  asyncWrapper(onboardController.createBusiness),
);

export default router;
