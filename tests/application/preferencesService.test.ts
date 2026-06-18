import { GlobalPolicy } from "../../src/domain/types";
import { buildService } from "../helpers";

const EU_MARKETING_SMS: GlobalPolicy = {
  id: "eu-no-marketing-sms",
  category: "marketing",
  channel: "sms",
  region: "EU",
  effect: "deny",
  description: "Marketing SMS not permitted in the EU",
};

function findPref(
  prefs: Awaited<
    ReturnType<ReturnType<typeof buildService>["service"]["getPreferences"]>
  >["preferences"],
  category: string,
  channel: string,
) {
  return prefs.find((p) => p.category === category && p.channel === channel);
}

describe("PreferencesService — brief scenarios", () => {
  // Scenario 1: new user gets defaults (transactional_email ON, marketing_email OFF).
  it("returns sensible defaults for a brand-new user", async () => {
    const { service } = buildService();
    const { preferences } = await service.getPreferences("new-user");

    expect(findPref(preferences, "transactional", "email")).toMatchObject({
      enabled: true,
      source: "default",
    });
    expect(findPref(preferences, "marketing", "email")).toMatchObject({
      enabled: false,
      source: "default",
    });
  });

  // Scenario 2: user disables marketing email; transactional stays on.
  it("reflects a user opt-out without affecting other preferences", async () => {
    const { service } = buildService();
    await service.updatePreferences("user-1", {
      channels: [{ category: "marketing", channel: "email", enabled: false }],
    });

    const { preferences } = await service.getPreferences("user-1");
    expect(findPref(preferences, "marketing", "email")).toMatchObject({
      enabled: false,
      source: "user",
    });
    expect(findPref(preferences, "transactional", "email")).toMatchObject({
      enabled: true,
    });

    const decision = await service.evaluate({
      userId: "user-1",
      notificationType: "marketing",
      channel: "email",
      region: "US",
      datetime: "2026-05-21T12:00:00Z",
    });
    expect(decision).toEqual({ decision: "deny", reason: "disabled_by_user" });
  });

  // Scenario 3: quiet hours block marketing push but not transactional.
  it("applies quiet hours to non-critical categories only", async () => {
    const { service } = buildService();
    await service.updatePreferences("user-2", {
      channels: [{ category: "marketing", channel: "push", enabled: true }],
      quietHours: { timezone: "Europe/Berlin", start: "22:00", end: "08:00" },
    });

    const duringQuiet = "2026-05-21T21:30:00Z"; // 23:30 Berlin

    const marketing = await service.evaluate({
      userId: "user-2",
      notificationType: "marketing",
      channel: "push",
      region: "US",
      datetime: duringQuiet,
    });
    expect(marketing).toMatchObject({
      decision: "deny",
      reason: "quiet_hours",
    });

    const transactional = await service.evaluate({
      userId: "user-2",
      notificationType: "transactional",
      channel: "push",
      region: "US",
      datetime: duringQuiet,
    });
    expect(transactional).toEqual({ decision: "allow", reason: "allowed" });
  });

  // Scenario 4: global policy blocks marketing SMS in the EU regardless of prefs.
  it("honors global policies during evaluation", async () => {
    const { service } = buildService([EU_MARKETING_SMS]);
    await service.updatePreferences("user-3", {
      channels: [{ category: "marketing", channel: "sms", enabled: true }],
    });

    const inEu = await service.evaluate({
      userId: "user-3",
      notificationType: "marketing",
      channel: "sms",
      region: "EU",
      datetime: "2026-05-21T12:00:00Z",
    });
    expect(inEu).toMatchObject({
      decision: "deny",
      reason: "blocked_by_global_policy",
    });

    const inUs = await service.evaluate({
      userId: "user-3",
      notificationType: "marketing",
      channel: "sms",
      region: "US",
      datetime: "2026-05-21T12:00:00Z",
    });
    expect(inUs).toEqual({ decision: "allow", reason: "allowed" });
  });

  // Scenario 5: applying the same change twice yields the same state.
  it("is idempotent for repeated updates", async () => {
    const { service } = buildService();
    const cmd = {
      channels: [
        {
          category: "marketing" as const,
          channel: "email" as const,
          enabled: false,
        },
      ],
    };

    const first = await service.updatePreferences("user-4", cmd);
    const second = await service.updatePreferences("user-4", cmd);

    expect(second).toEqual(first);

    const userOverrides = (
      await service.getPreferences("user-4")
    ).preferences.filter((p) => p.source === "user");
    expect(userOverrides).toHaveLength(1);
  });
});
