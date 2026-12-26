import type { Server } from "node:http";

async function main(): Promise<void> {
  // Dynamic imports allow configuration failures to be reported safely.
  const { env } = await import("./config/env.config.js");
  const { logger } = await import("./utils/logger.js");
  const { prisma } = await import("./config/prisma.config.js");
  let server: Server | undefined;
  let stopping = false;

  const shutdown = async (reason: string, exitCode = 0): Promise<void> => {
    if (stopping) return;
    stopping = true;
    logger.info("Shutting down", { reason });
    const timeout = setTimeout(() => {
      server?.closeAllConnections();
      logger.error("Graceful shutdown timed out");
      process.exit(1);
    }, 10_000);
    timeout.unref();
    try {
      if (server?.listening) {
        await new Promise<void>((resolve, reject) => server!.close((error) => error ? reject(error) : resolve()));
      }
    } catch {
      exitCode = 1;
      logger.error("Failed to close HTTP server");
    } finally {
      try { await prisma.$disconnect(); }
      catch { exitCode = 1; logger.error("Failed to disconnect Prisma"); }
      clearTimeout(timeout);
      process.exitCode = exitCode;
    }
  };

  process.once("SIGINT", () => { void shutdown("SIGINT"); });
  process.once("SIGTERM", () => { void shutdown("SIGTERM"); });

  try {
    const { app } = await import("./app.js");
    server = app.listen(env.PORT);
    server.once("listening", () => logger.info("Server listening", { port: env.PORT, environment: env.NODE_ENV }));
    server.once("error", () => { logger.error("HTTP server failed"); void shutdown("server error", 1); });
  } catch {
    logger.error("Server initialization failed");
    await shutdown("startup failure", 1);
  }
}

void main().catch((error: unknown) => {
  // Logger itself depends on validated configuration, so use stderr at bootstrap.
  const message = error instanceof Error && error.message.startsWith("Missing or invalid environment variables:") ? error.message : "Backend bootstrap failed";
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
});
