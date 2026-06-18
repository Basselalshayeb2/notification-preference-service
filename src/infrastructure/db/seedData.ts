import { GlobalPolicy } from "../../domain/types";

export const SAMPLE_POLICIES: GlobalPolicy[] = [
  {
    id: "eu-no-marketing-sms",
    category: "marketing",
    channel: "sms",
    region: "EU",
    effect: "deny",
    description: "Marketing SMS is not permitted in the EU",
  },
];
