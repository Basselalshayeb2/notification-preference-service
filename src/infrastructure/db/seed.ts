import { loadConfig } from "../../config";
import { createLogger } from "../../logger";
import { createPool } from "./pool";
import { SAMPLE_POLICIES } from "./seedData";

async function seed(): Promise<void> {
  const config = loadConfig();
  const logger = createLogger(config);
  const pool = createPool(config);
  try {
    for (const p of SAMPLE_POLICIES) {
      await pool.query(
        `INSERT INTO global_policies (id, category, channel, region, effect, description)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO UPDATE SET
           category = EXCLUDED.category,
           channel = EXCLUDED.channel,
           region = EXCLUDED.region,
           effect = EXCLUDED.effect,
           description = EXCLUDED.description`,
        [
          p.id,
          p.category,
          p.channel,
          p.region,
          p.effect,
          p.description ?? null,
        ],
      );
    }
    logger.info({ count: SAMPLE_POLICIES.length }, "global policies seeded");
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error("seed failed:", err);
  process.exit(1);
});
