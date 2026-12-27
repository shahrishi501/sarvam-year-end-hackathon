import createHttpError from "http-errors";
import {
  SarvamAIError,
  SarvamAITimeoutError,
  type SarvamAIClient,
} from "sarvamai";
import { logger } from "../utils/logger.js";
import type { LLMProvider, StructuredInput } from "./llm.provider.js";

export class SarvamProvider implements LLMProvider {
  constructor(private readonly client: Pick<SarvamAIClient, "chat">) {}

  async generateStructured(input: StructuredInput): Promise<unknown> {
    let content: string | null | undefined;
    try {
      const response = await this.client.chat.completionsV2({
        model: "sarvam-105b",
        stream: false,
        messages: [
          { role: "system", content: input.systemPrompt },
          { role: "user", content: input.userPrompt },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: input.schemaName,
            strict: true,
            schema: input.schema,
          },
        },
      });
      content = response.choices?.[0]?.message?.content;
    } catch (error) {
      const sdkError = error instanceof SarvamAIError ? error : undefined;
      const status = sdkError?.statusCode;
      const timeout = error instanceof SarvamAITimeoutError || status === 504;
      logger.error("Sarvam structured request failed", {
        schema: input.schemaName,
        upstreamStatus: status,
        upstreamRequestId: sdkError?.requestId,
        timeout,
      });
      if (timeout) throw createHttpError(504, "Sarvam request timed out");
      if (status === 429 || status === 503)
        throw createHttpError(503, "Sarvam temporarily unavailable");
      throw createHttpError(502, "Sarvam request failed");
    }

    try {
      if (!content?.trim()) throw new Error("Empty completion");
      return JSON.parse(content) as unknown;
    } catch {
      logger.error("Invalid Sarvam JSON response", {
        schema: input.schemaName,
      });
      throw createHttpError(502, "Invalid Sarvam response");
    }
  }
}
