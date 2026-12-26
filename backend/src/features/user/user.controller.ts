import type { Request, Response } from "express";
import createHttpError from "http-errors";
import { sendSuccess } from "../../utils/api-response.js";
import type { UserService } from "./user.service.js";

export class UserController {
  constructor(private readonly userService: UserService) {}

  getMe = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw createHttpError(401, "Unauthorized");

    const data = await this.userService.getMe(req.user.id);
    sendSuccess(res, 200, "User retrieved successfully", data);
  };
}
