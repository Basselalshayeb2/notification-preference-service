import {
  Channel,
  ChannelPreference,
  GlobalPolicy,
  NotificationCategory,
  QuietHours,
  Region,
} from "../domain/types";

export interface PreferencesRepository {
  getUserOverrides(userId: string): Promise<ChannelPreference[]>;
  upsertUserPreference(userId: string, pref: ChannelPreference): Promise<void>;
  getQuietHours(userId: string): Promise<QuietHours | null>;
  setQuietHours(userId: string, quietHours: QuietHours | null): Promise<void>;
}

export interface PolicyRepository {
  findApplicable(
    category: NotificationCategory,
    channel: Channel,
    region: Region,
  ): Promise<GlobalPolicy[]>;
}
