import winston from "winston";
import { env } from "../config/env.config.js";

const { combine, timestamp, json, colorize, printf } = winston.format;

export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  defaultMeta: { service: "sarvam-backend" },
  format: env.NODE_ENV === "production"
    ? combine(timestamp(), json())
    : combine(timestamp(), colorize(), printf(({ timestamp: time, level, message, ...meta }) => {
        const context = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
        return `${String(time)} [${level}]: ${String(message)}${context}`;
      })),
  transports: [new winston.transports.Console()],
});
