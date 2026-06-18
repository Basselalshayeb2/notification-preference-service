import pino, { Logger } from "pino";
import { AppConfig } from "./config";

export function createLogger(config: AppConfig): Logger {
  return pino({
    level: config.logLevel,
    transport:
      config.nodeEnv === "development" ? { target: "pino-pretty" } : undefined,
  });
}
