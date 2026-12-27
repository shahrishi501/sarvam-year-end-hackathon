import { SarvamAIClient } from "sarvamai";
import { env } from "./env.config.js";

export const sarvamClient = new SarvamAIClient({
  apiSubscriptionKey: env.SARVAM_API_KEY,
});
