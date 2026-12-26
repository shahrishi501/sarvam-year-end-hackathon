import type { LLMProvider, StructuredInput } from "./llm.provider.js";

export class SarvamProvider implements LLMProvider {
  constructor(private readonly apiKey: string) {}

  async generateStructured(input: StructuredInput) {
    console.log("--------------------------------------------------")
    console.log("Generating structured data with SarvamProvider...");
    const response = await fetch(
      "https://api.sarvam.ai/v2/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-subscription-key": this.apiKey,
        },
        body: JSON.stringify({
          model: "sarvam-105b",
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
        }),
      }
    );
    console.log("API Response:", response);
    console.log(
      "********************************************************"
    )

    if (!response.ok) {
      throw new Error(`Sarvam API failed: ${response.status}`);
    }

    const result = await response.json();

    console.log("Sarvam API Result:", result);

    return JSON.parse(result.choices[0].message.content);
  }
}