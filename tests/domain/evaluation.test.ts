import { decide, EvaluationContext } from "../../src/domain/evaluation";
import { EffectivePreference, GlobalPolicy } from "../../src/domain/types";

const enabledUser: EffectivePreference = {
  category: "marketing",
  channel: "email",
  enabled: true,
  source: "user",
};

function ctx(overrides: Partial<EvaluationContext> = {}): EvaluationContext {
  return {
    category: "marketing",
    channel: "email",
    region: "US",
    datetime: "2026-05-21T12:00:00Z",
    preference: enabledUser,
    quietHours: null,
    policies: [],
    ...overrides,
  };
}

describe("decide (pure engine)", () => {
  it("allows when enabled, no policy, outside quiet hours", () => {
    expect(decide(ctx())).toEqual({ decision: "allow", reason: "allowed" });
  });

  it("denies via global policy before anything else (highest precedence)", () => {
    const policy: GlobalPolicy = {
      id: "eu-no-marketing-sms",
      category: "marketing",
      channel: "sms",
      region: "EU",
      effect: "deny",
      description: "Marketing SMS not permitted in the EU",
    };
    const decision = decide(
      ctx({ channel: "sms", region: "EU", policies: [policy] }),
    );
    expect(decision.decision).toBe("deny");
    expect(decision.reason).toBe("blocked_by_global_policy");
  });

  it("respects policy wildcards", () => {
    const policy: GlobalPolicy = {
      id: "all-marketing-off-in-eu",
      category: "marketing",
      channel: "*",
      region: "EU",
      effect: "deny",
    };
    expect(decide(ctx({ region: "EU", policies: [policy] })).reason).toBe(
      "blocked_by_global_policy",
    );
  });

  it("distinguishes user vs default opt-out reasons", () => {
    expect(
      decide(
        ctx({ preference: { ...enabledUser, enabled: false, source: "user" } }),
      ).reason,
    ).toBe("disabled_by_user");
    expect(
      decide(
        ctx({
          preference: { ...enabledUser, enabled: false, source: "default" },
        }),
      ).reason,
    ).toBe("disabled_by_default");
  });

  it("blocks non-critical categories during quiet hours", () => {
    const decision = decide(
      ctx({
        datetime: "2026-05-21T21:30:00Z", // 23:30 Berlin
        quietHours: { timezone: "Europe/Berlin", start: "22:00", end: "08:00" },
      }),
    );
    expect(decision).toMatchObject({ decision: "deny", reason: "quiet_hours" });
  });

  it("lets critical categories bypass quiet hours", () => {
    const decision = decide(
      ctx({
        category: "transactional",
        preference: {
          category: "transactional",
          channel: "email",
          enabled: true,
          source: "default",
        },
        datetime: "2026-05-21T21:30:00Z",
        quietHours: { timezone: "Europe/Berlin", start: "22:00", end: "08:00" },
      }),
    );
    expect(decision).toEqual({ decision: "allow", reason: "allowed" });
  });
});
