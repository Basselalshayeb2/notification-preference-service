import { Pool } from "pg";
import { PreferencesRepository } from "../../application/ports";
import { ChannelPreference, QuietHours } from "../../domain/types";

export class PgPreferencesRepository implements PreferencesRepository {
  constructor(private readonly pool: Pool) {}

  async getUserOverrides(userId: string): Promise<ChannelPreference[]> {
    const { rows } = await this.pool.query(
      "SELECT category, channel, enabled FROM user_preferences WHERE user_id = $1",
      [userId],
    );
    return rows.map((r) => ({
      category: r.category,
      channel: r.channel,
      enabled: r.enabled,
    }));
  }

  async upsertUserPreference(
    userId: string,
    pref: ChannelPreference,
  ): Promise<void> {
    await this.pool.query(
      `INSERT INTO user_preferences (user_id, category, channel, enabled, updated_at)
       VALUES ($1, $2, $3, $4, now())
       ON CONFLICT (user_id, category, channel)
       DO UPDATE SET enabled = EXCLUDED.enabled, updated_at = now()`,
      [userId, pref.category, pref.channel, pref.enabled],
    );
  }

  async getQuietHours(userId: string): Promise<QuietHours | null> {
    const { rows } = await this.pool.query(
      "SELECT timezone, start_time, end_time FROM user_quiet_hours WHERE user_id = $1",
      [userId],
    );
    const row = rows[0];
    if (!row) return null;
    return { timezone: row.timezone, start: row.start_time, end: row.end_time };
  }

  async setQuietHours(
    userId: string,
    quietHours: QuietHours | null,
  ): Promise<void> {
    if (quietHours === null) {
      await this.pool.query("DELETE FROM user_quiet_hours WHERE user_id = $1", [
        userId,
      ]);
      return;
    }
    await this.pool.query(
      `INSERT INTO user_quiet_hours (user_id, timezone, start_time, end_time, updated_at)
       VALUES ($1, $2, $3, $4, now())
       ON CONFLICT (user_id)
       DO UPDATE SET timezone = EXCLUDED.timezone,
                     start_time = EXCLUDED.start_time,
                     end_time = EXCLUDED.end_time,
                     updated_at = now()`,
      [userId, quietHours.timezone, quietHours.start, quietHours.end],
    );
  }
}
