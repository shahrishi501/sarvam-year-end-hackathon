import type { AuthSession } from "../config/auth.config.js";
import type { Business } from "../generated/prisma/client.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthSession["user"];
      session?: AuthSession["session"];
      business?: Business;
    }
  }
}

export {};
