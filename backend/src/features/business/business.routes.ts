import { Router } from "express";
import { requireAuth } from "../../middleware/authenticate.js";
import { createRequireBusiness } from "../../middleware/require-business.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { asyncWrapper } from "../../utils/async-wrapper.js";
import { BusinessController } from "./business.controller.js";
import {
  updateBusinessValidation,
  renameCategoryValidation,
} from "./business.schema.js";
import { BusinessService } from "./business.service.js";

const router = Router();
const businessService = new BusinessService();
const businessController = new BusinessController(businessService);
const requireBusiness = createRequireBusiness(businessService);

router.get(
  "/",
  requireAuth,
  requireBusiness,
  asyncWrapper(businessController.getBusiness),
);

router.patch(
  "/",
  requireAuth,
  validate(updateBusinessValidation),
  requireBusiness,
  asyncWrapper(businessController.updateBusiness),
);

router.patch(
  "/categories/:categoryId",
  requireAuth,
  validate(renameCategoryValidation),
  requireBusiness,
  asyncWrapper(businessController.renameCategory),
);

export default router;
