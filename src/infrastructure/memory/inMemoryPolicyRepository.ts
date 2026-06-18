import { PolicyRepository } from "../../application/ports";
import {
  Channel,
  GlobalPolicy,
  NotificationCategory,
  Region,
} from "../../domain/types";

export class InMemoryPolicyRepository implements PolicyRepository {
  constructor(private readonly policies: GlobalPolicy[] = []) {}

  async findApplicable(
    category: NotificationCategory,
    channel: Channel,
    region: Region,
  ): Promise<GlobalPolicy[]> {
    return this.policies.filter(
      (p) =>
        (p.category === "*" || p.category === category) &&
        (p.channel === "*" || p.channel === channel) &&
        (p.region === "*" || p.region === region),
    );
  }
}
