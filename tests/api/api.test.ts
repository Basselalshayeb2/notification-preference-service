import request from "supertest";
import { createApp } from "../../src/app";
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

function app(policies: GlobalPolicy[] = []) {
  const { service, logger } = buildService(policies);
  return createApp(service, logger);
}

describe("HTTP API", () => {
  it("GET /users/:id/preferences returns defaults for a new user", async () => {
    const res = await request(app()).get("/users/u1/preferences");
    expect(res.status).toBe(200);
    expect(res.body.userId).toBe("u1");
    expect(res.body.quietHours).toBeNull();
    const marketingEmail = res.body.preferences.find(
      (p: { category: string; channel: string }) =>
        p.category === "marketing" && p.channel === "email",
    );
    expect(marketingEmail).toMatchObject({ enabled: false, source: "default" });
  });

  it("POST /users/:id/preferences updates channels and quiet hours", async () => {
    const server = app();
    const res = await request(server)
      .post("/users/u2/preferences")
      .send({
        channels: [{ category: "marketing", channel: "email", enabled: false }],
        quietHours: { timezone: "Europe/Berlin", start: "22:00", end: "08:00" },
      });
    expect(res.status).toBe(200);
    expect(res.body.quietHours).toEqual({
      timezone: "Europe/Berlin",
      start: "22:00",
      end: "08:00",
    });
    const marketingEmail = res.body.preferences.find(
      (p: { category: string; channel: string }) =>
        p.category === "marketing" && p.channel === "email",
    );
    expect(marketingEmail).toMatchObject({ enabled: false, source: "user" });
  });

  it("POST /evaluate denies via global policy", async () => {
    const res = await request(app([EU_MARKETING_SMS]))
      .post("/evaluate")
      .send({
        userId: "user-1",
        notificationType: "marketing",
        channel: "sms",
        region: "EU",
        datetime: "2026-05-21T21:30:00Z",
      });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      decision: "deny",
      reason: "blocked_by_global_policy",
    });
  });

  it("rejects invalid input with 400 and validation details", async () => {
    const res = await request(app()).post("/evaluate").send({
      userId: "user-1",
      notificationType: "not_a_category",
      channel: "email",
      region: "US",
      datetime: "2026-05-21T21:30:00Z",
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("validation_error");
  });

  it("rejects an empty update body with 400", async () => {
    const res = await request(app()).post("/users/u3/preferences").send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("validation_error");
  });

  it("GET /health returns ok", async () => {
    const res = await request(app()).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});
