import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";
import { logger } from "../utils/logger.js";

export const requestLogger: RequestHandler = (req, res, next) => {
  const requestId = randomUUID();
  const started = process.hrtime.bigint();
  // Capture only safe route information (never query strings or auth tokens).
  const isAuth = req.path === "/api/auth" || req.path.startsWith("/api/auth/");
  res.locals.requestId = requestId;
  res.setHeader("X-Request-ID", requestId);

  const log = () => {
    const route: unknown = req.route?.path;
    const path = isAuth ? "/api/auth/*" : typeof route === "string" ? `${req.baseUrl}${route}` : "<unmatched>";
    logger.info("HTTP request", {
      requestId,
      method: req.method,
      path,
      status: res.statusCode,
      durationMs: Number(process.hrtime.bigint() - started) / 1e6,
      aborted: !res.writableFinished,
    });
  };
  res.once("finish", log);
  res.once("close", () => { if (!res.writableFinished) log(); });
  next();
};
