import type { CorsOptions } from "cors";
import { env } from "./env.config.js";

export const corsOptions: CorsOptions = {
  origin: env.CLIENT_URL,
  credentials: true,
  exposedHeaders: ["X-Request-ID"],
};
