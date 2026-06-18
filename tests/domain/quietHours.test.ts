import { isWithinQuietHours } from "../../src/domain/quietHours";
import { QuietHours } from "../../src/domain/types";

const overnight: QuietHours = {
  timezone: "Europe/Berlin",
  start: "22:00",
  end: "08:00",
};
const daytime: QuietHours = {
  timezone: "Europe/Berlin",
  start: "09:00",
  end: "17:00",
};

describe("isWithinQuietHours", () => {
  it("treats an overnight window as quiet late at night (local time)", () => {
    // 21:30 UTC == 23:30 in Berlin (CEST, +2) on this date -> inside 22:00-08:00.
    expect(isWithinQuietHours(overnight, "2026-05-21T21:30:00Z")).toBe(true);
  });

  it("treats an overnight window as quiet early in the morning", () => {
    // 05:00 UTC == 07:00 Berlin -> still inside 22:00-08:00.
    expect(isWithinQuietHours(overnight, "2026-05-21T05:00:00Z")).toBe(true);
  });

  it("is not quiet during the day for an overnight window", () => {
    // 12:00 UTC == 14:00 Berlin -> outside 22:00-08:00.
    expect(isWithinQuietHours(overnight, "2026-05-21T12:00:00Z")).toBe(false);
  });

  it("respects the user timezone rather than UTC", () => {
    // 23:30 UTC == 01:30 Berlin -> inside the overnight window.
    expect(isWithinQuietHours(overnight, "2026-05-21T23:30:00Z")).toBe(true);
  });

  it("handles a same-day window", () => {
    expect(isWithinQuietHours(daytime, "2026-05-21T10:00:00Z")).toBe(true); // 12:00 Berlin
    expect(isWithinQuietHours(daytime, "2026-05-21T18:00:00Z")).toBe(false); // 20:00 Berlin
  });
});
