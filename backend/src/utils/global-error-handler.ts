import type { ErrorRequestHandler } from "express";
import createHttpError from "http-errors";
import { z } from "zod";
import { Prisma } from "../generated/prisma/client.js";
import { sendError } from "./api-response.js";
import { logger } from "./logger.js";

export const globalErrorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) { next(error); return; }

  if (error instanceof z.ZodError) {
    sendError(res, 400, "Validation failed", "VALIDATION_ERROR", error.issues.map((issue) => ({ path: issue.path.map(String).join("."), code: issue.code, message: issue.message })));
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") { sendError(res, 409, "Resource already exists", "CONFLICT"); return; }
    if (error.code === "P2025") { sendError(res, 404, "Resource not found", "NOT_FOUND"); return; }
    if (error.code === "P2003") { sendError(res, 409, "Resource relationship conflict", "CONFLICT"); return; }
    if (["P1001", "P1002", "P2024"].includes(error.code)) {
      logger.error("Database unavailable", { requestId: res.locals.requestId, code: error.code });
      sendError(res, 503, "Service temporarily unavailable", "SERVICE_UNAVAILABLE"); return;
    }
  }

  if (createHttpError.isHttpError(error) && error.status < 500) {
    const codes: Record<number, string> = { 400: "BAD_REQUEST", 401: "UNAUTHORIZED", 403: "FORBIDDEN", 404: "NOT_FOUND", 409: "CONFLICT", 413: "PAYLOAD_TOO_LARGE", 429: "TOO_MANY_REQUESTS" };
    const bodyParserError = "type" in error && error.type === "entity.parse.failed";
    sendError(res, error.status, bodyParserError ? "Malformed request body" : error.expose ? error.message : "Request failed", codes[error.status] ?? "HTTP_ERROR");
    return;
  }

  // Avoid logging arbitrary error messages/stacks, which may contain credentials.
  logger.error("Unexpected server error", { requestId: res.locals.requestId, errorType: error instanceof Error ? error.name : typeof error, ...(error instanceof Prisma.PrismaClientKnownRequestError ? { code: error.code } : {}) });
  const status = createHttpError.isHttpError(error) && error.status >= 500 && error.status <= 599 ? error.status : 500;
  sendError(res, status, "Internal server error", "INTERNAL_SERVER_ERROR");
};
