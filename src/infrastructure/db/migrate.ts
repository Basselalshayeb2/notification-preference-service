import { loadConfig } from "../../config";
import { createLogger } from "../../logger";
import { createPool } from "./pool";
import { SCHEMA_SQL } from "./schema";

async function migrate(): Promise<void> {
  const config = loadConfig();
  const logger = createLogger(config);
  const pool = createPool(config);
  try {
    await pool.query(SCHEMA_SQL);
    logger.info("database schema applied");
  } finally {
    await pool.end();
  }
}

migrate().catch((err) => {
  console.error("migration failed:", err);
  process.exit(1);
});
