import z from "zod";
import type { LLMProvider } from "../../sarvam/llm.provider.js";
import { PRODUCT_EXTRACTION_PROMPT } from "./catalog.prompt.js";
import { productExtractionSchema } from "./catalog.schema.js";
import { prisma } from "../../config/prisma.config.js";

export class CatalogService {
  constructor(private readonly llm: LLMProvider) {}

  async createDraft(
    transcript: string,
    businessId: string,
    userId: string
  ) {


    const result = await this.llm.generateStructured({
      systemPrompt: PRODUCT_EXTRACTION_PROMPT,
      userPrompt: transcript,
      schemaName: "product_extraction",
      schema: z.toJSONSchema(productExtractionSchema),
    });

    console.log("LLM Result:", result);
    console.log("********************************************************");

    const product = productExtractionSchema.parse(result);


    console.log("Parsed Product:", product);

    return prisma.productDraft.create({
      data: {
        businessId,
        userId ,
        name: product.name,
        price: product.price,
        stock: product.stock,
        status: "PENDING",
        revisionCount: 0,
      },
    });
  }
}