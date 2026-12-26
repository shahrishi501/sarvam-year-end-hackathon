import { Router } from "express";
import { requireAuth } from "../../middleware/authenticate.js";
import { asyncWrapper } from "../../utils/async-wrapper.js";
import { UserController } from "./user.controller.js";
import { UserService } from "./user.service.js";

const router = Router();
const userService = new UserService();
const userController = new UserController(userService);

router.get("/me", requireAuth, asyncWrapper(userController.getMe));

export default router;
