import { DateTime, IANAZone } from "luxon";
import { z } from "zod";
import { CATEGORIES, CHANNELS } from "../domain/types";

const categorySchema = z.enum(CATEGORIES);
const channelSchema = z.enum(CHANNELS);

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "expected time in HH:mm format");

const timezoneSchema = z
  .string()
  .refine(
    (tz) => IANAZone.isValidZone(tz),
    "expected a valid IANA timezone, e.g. Europe/Berlin",
  );

export const quietHoursSchema = z.object({
  timezone: timezoneSchema,
  start: timeSchema,
  end: timeSchema,
});

export const updatePreferencesSchema = z
  .object({
    channels: z
      .array(
        z.object({
          category: categorySchema,
          channel: channelSchema,
          enabled: z.boolean(),
        }),
      )
      .optional(),
    quietHours: quietHoursSchema.nullable().optional(),
  })
  .refine(
    (body) => body.channels !== undefined || body.quietHours !== undefined,
    {
      message: 'provide at least one of "channels" or "quietHours"',
    },
  );

export const evaluateSchema = z.object({
  userId: z.string().min(1),
  notificationType: categorySchema,
  channel: channelSchema,
  region: z.string().min(1),
  datetime: z
    .string()
    .refine(
      (s) => DateTime.fromISO(s).isValid,
      "expected a valid ISO-8601 datetime",
    ),
});

export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;
export type EvaluateInput = z.infer<typeof evaluateSchema>;
