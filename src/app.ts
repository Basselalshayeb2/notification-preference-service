import express, { Express } from "express";
import { Logger } from "pino";
import { PreferencesService } from "./application/preferencesService";
import { errorHandler } from "./api/errorHandler";
import { evaluateRouter } from "./api/routes/evaluate";
import { healthRouter } from "./api/routes/health";
import { preferencesRouter } from "./api/routes/preferences";

export function createApp(
  service: PreferencesService,
  logger: Logger,
): Express {
  const app = express();
  app.use(express.json());

  app.use(healthRouter());
  app.use(preferencesRouter(service));
  app.use(evaluateRouter(service));

  app.use(errorHandler(logger));

  return app;
}
