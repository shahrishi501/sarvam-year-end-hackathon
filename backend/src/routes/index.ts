import { Router } from "express";
import healthRouter from "../features/health/health.routes.js";
import catalogRouter from "../features/catalog/catalog.routes.js";
import onboardRouter from "../features/onboard/onboard.routes.js";
import userRouter from "../features/user/user.routes.js";
import businessRouter from "../features/business/business.routes.js";
import transactionsRouter from "../features/transactions/transactions.routes.js";

const router = Router();
router.use("/health", healthRouter);
router.use("/catalog", catalogRouter);
router.use("/onboard", onboardRouter);
router.use("/users", userRouter);
router.use("/business", businessRouter);
router.use("/transactions", transactionsRouter);

export default router;
