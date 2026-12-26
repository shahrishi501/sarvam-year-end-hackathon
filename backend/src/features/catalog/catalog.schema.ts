import z from "zod";

export const productExtractionSchema = z.object({
  name: z.string().nullable(),
  price: z.number().nonnegative().nullable(),
  stock: z.number().int().nonnegative().nullable(),
  category: z.string().nullable(),
});

export const createDraftSchema = z.strictObject({
  transcript: z.string().trim().min(1),
});

export const createDraftValidation = { body: createDraftSchema };
