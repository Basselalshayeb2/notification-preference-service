import {
  CATEGORIES,
  CHANNELS,
  Channel,
  ChannelPreference,
  NotificationCategory,
} from "./types";

interface CategoryMeta {
  critical: boolean;
}

export const CATEGORY_META: Record<NotificationCategory, CategoryMeta> = {
  transactional: { critical: true },
  security: { critical: true },
  account: { critical: false },
  product_update: { critical: false },
  marketing: { critical: false },
};

export function isCritical(category: NotificationCategory): boolean {
  return CATEGORY_META[category].critical;
}

const ENABLED_BY_DEFAULT: Record<NotificationCategory, readonly Channel[]> = {
  transactional: ["email", "sms", "push"],
  security: ["email", "sms", "push"],
  account: ["email", "push"],
  product_update: ["email", "push"],
  marketing: [],
};

export function defaultPreferences(): ChannelPreference[] {
  const out: ChannelPreference[] = [];
  for (const category of CATEGORIES) {
    for (const channel of CHANNELS) {
      out.push({
        category,
        channel,
        enabled: ENABLED_BY_DEFAULT[category].includes(channel),
      });
    }
  }
  return out;
}
