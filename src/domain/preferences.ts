import { defaultPreferences } from "./catalog";
import {
  Channel,
  ChannelPreference,
  EffectivePreference,
  NotificationCategory,
} from "./types";

function key(category: NotificationCategory, channel: Channel): string {
  return `${category}:${channel}`;
}

export function resolveEffectivePreferences(
  overrides: ChannelPreference[],
): EffectivePreference[] {
  const overrideMap = new Map<string, ChannelPreference>();
  for (const o of overrides) overrideMap.set(key(o.category, o.channel), o);

  return defaultPreferences().map((def) => {
    const override = overrideMap.get(key(def.category, def.channel));
    return override
      ? { ...override, source: "user" as const }
      : { ...def, source: "default" as const };
  });
}

export function resolveOne(
  overrides: ChannelPreference[],
  category: NotificationCategory,
  channel: Channel,
): EffectivePreference {
  const found = resolveEffectivePreferences(overrides).find(
    (p) => p.category === category && p.channel === channel,
  );
  if (!found) {
    throw new Error(`No preference slot for ${category}/${channel}`);
  }
  return found;
}
