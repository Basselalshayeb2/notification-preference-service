import { createApp } from "./app";
import { PreferencesService } from "./application/preferencesService";
import { loadConfig } from "./config";
import { createPool } from "./infrastructure/db/pool";
import { PgPolicyRepository } from "./infrastructure/db/pgPolicyRepository";
import { PgPreferencesRepository } from "./infrastructure/db/pgPreferencesRepository";
import { createLogger } from "./logger";

async function main(): Promise<void> {
  const config = loadConfig();
  const logger = createLogger(config);
  const pool = createPool(config);

  const service = new PreferencesService(
    new PgPreferencesRepository(pool),
    new PgPolicyRepository(pool),
    logger,
  );

  const app = createApp(service, logger);
  const server = app.listen(config.port, () => {
    logger.info(
      { port: config.port },
      "notification-preferences-service listening",
    );
  });

  const shutdown = (signal: string) => {
    logger.info({ signal }, "shutting down");
    server.close(() => {
      void pool.end().finally(() => process.exit(0));
    });
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err) => {
  console.error("failed to start service:", err);
  process.exit(1);
});
