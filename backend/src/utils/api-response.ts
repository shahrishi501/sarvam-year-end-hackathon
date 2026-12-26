import type { Response } from "express";
import type { ErrorResponse, SuccessResponse } from "../types/api.types.js";

export function sendSuccess<T>(res: Response, status: number, message: string, data: T): void {
  const response: SuccessResponse<T> = { success: true, message, data };
  res.status(status).json(response);
}

export function sendError(res: Response, status: number, message: string, code: string, details?: unknown[]): void {
  const response: ErrorResponse = { success: false, message, error: { code, ...(details ? { details } : {}) } };
  res.status(status).json(response);
}
