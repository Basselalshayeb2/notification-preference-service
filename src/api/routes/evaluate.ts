import { Router } from "express";
import { PreferencesService } from "../../application/preferencesService";
import { evaluateSchema } from "../validation";

export function evaluateRouter(service: PreferencesService): Router {
  const router = Router();

  router.post("/evaluate", async (req, res, next) => {
    try {
      const request = evaluateSchema.parse(req.body);
      res.json(await service.evaluate(request));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
