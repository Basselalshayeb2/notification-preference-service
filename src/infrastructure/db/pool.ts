import { Pool } from "pg";
import { AppConfig } from "../../config";

export function createPool(config: AppConfig): Pool {
  return new Pool({
    connectionString: config.databaseUrl,
    max: config.dbPoolMax,
  });
}
