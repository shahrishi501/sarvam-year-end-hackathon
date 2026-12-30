import z from "zod";

export const createDraftSchema = z.strictObject({
  transcript: z.string().trim().min(1),
});

export const deleteProductSchema = z.strictObject({
  productId: z.string().uuid(),
});

export const approveDraftSchema = z.strictObject({
  draftId: z.string().uuid(),
});

export const productUpdateExtractionSchema = z.strictObject({
  name: z.string().trim().min(1).nullable(),
  description: z.string().trim().min(1).nullable(),
  price: z
    .number()
    .nonnegative()
    .max(9_999_999_999.99)
    .multipleOf(0.01)
    .nullable(),
  stock: z.number().int().nonnegative().max(2_147_483_647).nullable(),
  categoryId: z.uuid().nullable(),
  categoryAction: z.enum(["keep", "set", "clear"]),
});

export const productExtractionSchema = productUpdateExtractionSchema.omit({
  description: true,
  categoryAction: true,
});

// Also accept sparse patches, but never unknown fields or invalid values.
export const productUpdatePatchSchema = productUpdateExtractionSchema.partial();

// Constrain generation to the field types. Validate UUIDs, ranges and precision locally.
function outputSchema(schema: z.ZodObject) {
  const json = z.toJSONSchema(schema, {
    override({ jsonSchema }) {
      if (
        jsonSchema.type === "string" ||
        jsonSchema.type === "number" ||
        jsonSchema.type === "integer"
      ) {
        delete jsonSchema.format;
        delete jsonSchema.pattern;
        delete jsonSchema.minLength;
        delete jsonSchema.minimum;
        delete jsonSchema.maximum;
        delete jsonSchema.multipleOf;
      }
    },
  });
  delete json.$schema;
  return json;
}

export const productOutputSchema = outputSchema(productExtractionSchema);
export const productUpdateOutputSchema = outputSchema(
  productUpdateExtractionSchema,
);

export const createDraftValidation = { body: createDraftSchema };
export const approveDraftValidation = { params: approveDraftSchema };
export const discardDraftValidation = { params: approveDraftSchema };
export const updateDraftValidation = {
  params: approveDraftSchema,
  body: createDraftSchema,
};

export const deleteProductValidation = { params: deleteProductSchema };