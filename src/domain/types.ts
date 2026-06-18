export const CHANNELS = ["email", "sms", "push", "messenger"] as const;
export type Channel = (typeof CHANNELS)[number];

export const CATEGORIES = [
  "transactional",
  "security",
  "account",
  "product_update",
  "marketing",
] as const;
export type NotificationCategory = (typeof CATEGORIES)[number];

export type Region = string;

export type PreferenceSource = "user" | "default";

export interface ChannelPreference {
  category: NotificationCategory;
  channel: Channel;
  enabled: boolean;
}

export interface EffectivePreference extends ChannelPreference {
  source: PreferenceSource;
}

export interface QuietHours {
  timezone: string;
  start: string;
  end: string;
}

export type PolicyEffect = "deny";

export interface GlobalPolicy {
  id: string;
  category: NotificationCategory | "*";
  channel: Channel | "*";
  region: Region | "*";
  effect: PolicyEffect;
  description?: string;
}

export type DecisionOutcome = "allow" | "deny";

export const REASONS = [
  "allowed",
  "disabled_by_user",
  "disabled_by_default",
  "quiet_hours",
  "blocked_by_global_policy",
] as const;
export type DecisionReason = (typeof REASONS)[number];

export interface Decision {
  decision: DecisionOutcome;
  reason: DecisionReason;
  detail?: string;
}

export interface EvaluateRequest {
  userId: string;
  notificationType: NotificationCategory;
  channel: Channel;
  region: Region;
  datetime: string;
}
