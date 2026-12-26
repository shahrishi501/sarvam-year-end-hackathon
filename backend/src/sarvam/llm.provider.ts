export interface StructuredInput {
  systemPrompt: string;
  userPrompt: string;
  schemaName: string;
  schema: Record<string, unknown>;
}

export interface LLMProvider {
    generateStructured(input: StructuredInput): Promise<unknown>;
}