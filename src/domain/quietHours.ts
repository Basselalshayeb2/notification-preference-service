import { DateTime } from "luxon";
import { QuietHours } from "./types";

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":");
  return Number(h) * 60 + Number(m);
}

export function isWithinQuietHours(
  quietHours: QuietHours,
  instantIso: string,
): boolean {
  const local = DateTime.fromISO(instantIso, { zone: "utc" }).setZone(
    quietHours.timezone,
  );
  if (!local.isValid) {
    throw new Error(
      `Cannot evaluate quiet hours: invalid datetime "${instantIso}" or timezone "${quietHours.timezone}"`,
    );
  }

  const now = local.hour * 60 + local.minute;
  const start = toMinutes(quietHours.start);
  const end = toMinutes(quietHours.end);

  if (start === end) return false;
  if (start < end) return now >= start && now < end; // same-day window
  return now >= start || now < end; // overnight window
}
