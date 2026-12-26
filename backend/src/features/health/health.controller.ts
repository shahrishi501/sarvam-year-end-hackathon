import type { Request, Response } from "express";
import type { HealthService } from "./health.service.js";
import { sendSuccess } from "../../utils/api-response.js";

export class HealthController {
  constructor(private readonly service: HealthService) {}

  getHealth = async (_req: Request, res: Response): Promise<void> => {
    sendSuccess(res, 200, "Server is healthy", this.service.getHealth());
  };
}
