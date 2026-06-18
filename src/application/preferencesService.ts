import { Logger } from "pino";
import { decide } from "../domain/evaluation";
import { resolveEffectivePreferences, resolveOne } from "../domain/preferences";
import {
  Channel,
  Decision,
  EffectivePreference,
  EvaluateRequest,
  NotificationCategory,
  QuietHours,
} from "../domain/types";
import { PolicyRepository, PreferencesRepository } from "./ports";

export interface UpdateCommand {
  channels?: Array<{
    category: NotificationCategory;
    channel: Channel;
    enabled: boolean;
  }>;
  quietHours?: QuietHours | null;
}

export interface UserPreferencesView {
  userId: string;
  preferences: EffectivePreference[];
  quietHours: QuietHours | null;
}

export class PreferencesService {
  constructor(
    private readonly prefs: PreferencesRepository,
    private readonly policies: PolicyRepository,
    private readonly logger: Logger,
  ) {}

  async getPreferences(userId: string): Promise<UserPreferencesView> {
    const [overrides, quietHours] = await Promise.all([
      this.prefs.getUserOverrides(userId),
      this.prefs.getQuietHours(userId),
    ]);
    return {
      userId,
      preferences: resolveEffectivePreferences(overrides),
      quietHours,
    };
  }

  async updatePreferences(
    userId: string,
    cmd: UpdateCommand,
  ): Promise<UserPreferencesView> {
    for (const change of cmd.channels ?? []) {
      await this.prefs.upsertUserPreference(userId, change);
      this.logger.info(
        { event: "preference_changed", userId, ...change },
        "preference updated",
      );
    }

    if (cmd.quietHours !== undefined) {
      await this.prefs.setQuietHours(userId, cmd.quietHours);
      this.logger.info(
        { event: "quiet_hours_changed", userId, quietHours: cmd.quietHours },
        "quiet hours updated",
      );
    }

    return this.getPreferences(userId);
  }

  async evaluate(req: EvaluateRequest): Promise<Decision> {
    const [overrides, quietHours, policies] = await Promise.all([
      this.prefs.getUserOverrides(req.userId),
      this.prefs.getQuietHours(req.userId),
      this.policies.findApplicable(
        req.notificationType,
        req.channel,
        req.region,
      ),
    ]);

    const decision = decide({
      category: req.notificationType,
      channel: req.channel,
      region: req.region,
      datetime: req.datetime,
      preference: resolveOne(overrides, req.notificationType, req.channel),
      quietHours,
      policies,
    });

    this.logger.info(
      {
        event: "evaluation",
        userId: req.userId,
        notificationType: req.notificationType,
        channel: req.channel,
        region: req.region,
        datetime: req.datetime,
        decision: decision.decision,
        reason: decision.reason,
      },
      "notification evaluated",
    );

    return decision;
  }
}
