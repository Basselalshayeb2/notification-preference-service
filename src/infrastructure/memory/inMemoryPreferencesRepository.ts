import { PreferencesRepository } from "../../application/ports";
import { ChannelPreference, QuietHours } from "../../domain/types";

export class InMemoryPreferencesRepository implements PreferencesRepository {
  private readonly overrides = new Map<
    string,
    Map<string, ChannelPreference>
  >();
  private readonly quietHours = new Map<string, QuietHours>();

  async getUserOverrides(userId: string): Promise<ChannelPreference[]> {
    return [...(this.overrides.get(userId)?.values() ?? [])].map((p) => ({
      ...p,
    }));
  }

  async upsertUserPreference(
    userId: string,
    pref: ChannelPreference,
  ): Promise<void> {
    let forUser = this.overrides.get(userId);
    if (!forUser) {
      forUser = new Map();
      this.overrides.set(userId, forUser);
    }
    forUser.set(`${pref.category}:${pref.channel}`, { ...pref });
  }

  async getQuietHours(userId: string): Promise<QuietHours | null> {
    const qh = this.quietHours.get(userId);
    return qh ? { ...qh } : null;
  }

  async setQuietHours(
    userId: string,
    quietHours: QuietHours | null,
  ): Promise<void> {
    if (quietHours === null) {
      this.quietHours.delete(userId);
      return;
    }
    this.quietHours.set(userId, { ...quietHours });
  }
}
