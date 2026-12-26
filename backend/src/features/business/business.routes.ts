import { Router } from "express";
import { requireAuth } from "../../middleware/authenticate.js";
import { createRequireBusiness } from "../../middleware/require-business.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { asyncWrapper } from "../../utils/async-wrapper.js";
import { BusinessController } from "./business.controller.js";
import {
  getBusinessValidation,
  updateBusinessValidation,
} from "./business.schema.js";
import { BusinessService } from "./business.service.js";

const router = Router();
const businessService = new BusinessService();
const businessController = new BusinessController(businessService);
const requireBusiness = createRequireBusiness(businessService);

router.get(
  "/:businessId",
  requireAuth,
  validate(getBusinessValidation),
  requireBusiness,
  asyncWrapper(businessController.getBusiness),
);

router.patch(
  "/:businessId",
  requireAuth,
  validate(updateBusinessValidation),
  requireBusiness,
  asyncWrapper(businessController.updateBusiness),
);

export default router;
