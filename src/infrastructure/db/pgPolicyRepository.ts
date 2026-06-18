import { Pool } from "pg";
import { PolicyRepository } from "../../application/ports";
import {
  Channel,
  GlobalPolicy,
  NotificationCategory,
  Region,
} from "../../domain/types";

export class PgPolicyRepository implements PolicyRepository {
  constructor(private readonly pool: Pool) {}

  async findApplicable(
    category: NotificationCategory,
    channel: Channel,
    region: Region,
  ): Promise<GlobalPolicy[]> {
    const { rows } = await this.pool.query(
      `SELECT id, category, channel, region, effect, description
       FROM global_policies
       WHERE (category = $1 OR category = '*')
         AND (channel  = $2 OR channel  = '*')
         AND (region   = $3 OR region   = '*')`,
      [category, channel, region],
    );
    return rows.map((r) => ({
      id: r.id,
      category: r.category,
      channel: r.channel,
      region: r.region,
      effect: r.effect,
      description: r.description ?? undefined,
    }));
  }
}
