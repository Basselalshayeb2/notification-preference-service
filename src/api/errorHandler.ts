import { ErrorRequestHandler } from "express";
import { Logger } from "pino";
import { ZodError } from "zod";
import { DomainError } from "../domain/errors";

export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (err, _req, res, _next) => {
    if (err instanceof ZodError) {
      res
        .status(400)
        .json({ error: "validation_error", details: err.flatten() });
      return;
    }
    if (err instanceof DomainError) {
      res.status(err.status).json({ error: err.code, message: err.message });
      return;
    }
    logger.error({ err }, "unhandled error");
    res.status(500).json({ error: "internal_error" });
  };
}
