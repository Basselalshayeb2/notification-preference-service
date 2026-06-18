import { isCritical } from "./catalog";
import { isWithinQuietHours } from "./quietHours";
import {
  Channel,
  Decision,
  EffectivePreference,
  GlobalPolicy,
  NotificationCategory,
  QuietHours,
  Region,
} from "./types";

export interface EvaluationContext {
  category: NotificationCategory;
  channel: Channel;
  region: Region;
  datetime: string;
  preference: EffectivePreference;
  quietHours: QuietHours | null;
  policies: GlobalPolicy[];
}

function policyMatches(
  p: GlobalPolicy,
  category: NotificationCategory,
  channel: Channel,
  region: Region,
): boolean {
  return (
    (p.category === "*" || p.category === category) &&
    (p.channel === "*" || p.channel === channel) &&
    (p.region === "*" || p.region === region)
  );
}

export function decide(ctx: EvaluationContext): Decision {
  const policy = ctx.policies.find(
    (p) =>
      p.effect === "deny" &&
      policyMatches(p, ctx.category, ctx.channel, ctx.region),
  );
  if (policy) {
    return {
      decision: "deny",
      reason: "blocked_by_global_policy",
      detail: policy.description ?? policy.id,
    };
  }

  if (!ctx.preference.enabled) {
    return {
      decision: "deny",
      reason:
        ctx.preference.source === "user"
          ? "disabled_by_user"
          : "disabled_by_default",
    };
  }

  if (
    !isCritical(ctx.category) &&
    ctx.quietHours &&
    isWithinQuietHours(ctx.quietHours, ctx.datetime)
  ) {
    return {
      decision: "deny",
      reason: "quiet_hours",
      detail: `${ctx.quietHours.start}-${ctx.quietHours.end} ${ctx.quietHours.timezone}`,
    };
  }

  return { decision: "allow", reason: "allowed" };
}
