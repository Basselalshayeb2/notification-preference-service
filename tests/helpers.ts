import pino from "pino";
import { PreferencesService } from "../src/application/preferencesService";
import { GlobalPolicy } from "../src/domain/types";
import { InMemoryPolicyRepository } from "../src/infrastructure/memory/inMemoryPolicyRepository";
import { InMemoryPreferencesRepository } from "../src/infrastructure/memory/inMemoryPreferencesRepository";

const silentLogger = pino({ level: "silent" });

export function buildService(policies: GlobalPolicy[] = []) {
  const prefs = new InMemoryPreferencesRepository();
  const policyRepo = new InMemoryPolicyRepository(policies);
  const service = new PreferencesService(prefs, policyRepo, silentLogger);
  return { service, prefs, policyRepo, logger: silentLogger };
}
