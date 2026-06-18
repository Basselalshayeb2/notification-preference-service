import "dotenv/config";

export interface AppConfig {
  port: number;
  databaseUrl: string;
  dbPoolMax: number;
  logLevel: string;
  nodeEnv: string;
}

const DEFAULT_DATABASE_URL =
  "postgres://postgres:postgres@localhost:5432/notification_prefs";

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return {
    port: Number(env.PORT ?? 3000),
    databaseUrl: env.DATABASE_URL ?? DEFAULT_DATABASE_URL,
    dbPoolMax: Number(env.DB_POOL_MAX ?? 10),
    logLevel: env.LOG_LEVEL ?? "info",
    nodeEnv: env.NODE_ENV ?? "development",
  };
}
