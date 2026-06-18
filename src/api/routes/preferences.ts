import { Router } from "express";
import {
  PreferencesService,
  UpdateCommand,
} from "../../application/preferencesService";
import { updatePreferencesSchema } from "../validation";

export function preferencesRouter(service: PreferencesService): Router {
  const router = Router();

  router.get("/users/:id/preferences", async (req, res, next) => {
    try {
      res.json(await service.getPreferences(req.params.id));
    } catch (err) {
      next(err);
    }
  });

  router.post("/users/:id/preferences", async (req, res, next) => {
    try {
      const command = updatePreferencesSchema.parse(req.body) as UpdateCommand;
      res.json(await service.updatePreferences(req.params.id, command));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
