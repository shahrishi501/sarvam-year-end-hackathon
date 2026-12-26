import express from "express";
import cors from "cors";
import helmet from "helmet";
import createHttpError from "http-errors";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./config/auth.config.js";
import { corsOptions } from "./config/cors.config.js";
import { requestLogger } from "./middleware/request-logger.middleware.js";
import { globalErrorHandler } from "./utils/global-error-handler.js";
import routes from "./routes/index.js";

export const app = express();

app.disable("x-powered-by");
app.use(requestLogger);
app.use(helmet());
app.use(cors(corsOptions));

// Better Auth consumes the raw incoming request; mount before body parsers.
app.all("/api/auth/{*splat}", toNodeHandler(auth));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));
app.use("/api/v1", routes);

app.use((_req, _res, next) => next(createHttpError(404, "Route not found")));
app.use(globalErrorHandler);
