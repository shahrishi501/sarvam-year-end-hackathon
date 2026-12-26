import { Router } from "express";
import { HealthService } from "./health.service.js";
import { HealthController } from "./health.controller.js";
import { asyncWrapper } from "../../utils/async-wrapper.js";

const router = Router();
const service = new HealthService();
const controller = new HealthController(service);

router.get("/", asyncWrapper(controller.getHealth));

export default router;
