import { z } from "zod";
import { TransactionType } from "../../generated/prisma/enums.js";

export const category = z.enum([
  "Sales",
  "Services",
  "Fuel",
  "Labour",
  "Raw Materials",
  "Inventory",
  "Rent",
  "Utilities",
  "Transport",
  "Maintenance",
  "Refunds",
  "Other",
]);
const type = z.enum(TransactionType);
const date = z.iso
  .date()
  .refine((value) => !value.startsWith("0000"), "Invalid year");
const fields = z.strictObject({
  name: z.string().trim().min(1).max(150),
  type,
  amount: z.number().positive().max(9999999999.99).multipleOf(0.01),
  category,
  description: z.string().trim().min(1).max(500).nullable(),
  transactionDate: date,
});
export const extracted = z.strictObject({
  name: fields.shape.name.nullable(),
  type: type.nullable(),
  amount: fields.shape.amount.nullable(),
  category: category.nullable(),
  description: fields.shape.description,
  transactionDate: date.nullable(),
});
export const batch = z.strictObject({
  transactions: z.array(extracted).min(1).max(50),
});
export const complete = fields;

// Only send the shape to Sarvam. Enforce application constraints on the result.
const output = z.strictObject({
  name: z.string().nullable(),
  type: type.nullable(),
  amount: z.number().nullable(),
  category: category.nullable(),
  description: z.string().nullable(),
  transactionDate: z.string().nullable(),
});
function jsonSchema(schema: z.ZodObject) {
  const json = z.toJSONSchema(schema);
  delete json.$schema;
  return json;
}
export const batchOutput = jsonSchema(
  z.strictObject({ transactions: z.array(output) }),
);
export const updateOutput = jsonSchema(output);

const params = z.strictObject({ draftId: z.uuid() });
const version = z.int().nonnegative().max(2147483646);
const transcript = z.string().trim().min(1).max(5000);
const correction = fields
  .partial()
  .extend({ version })
  .refine((x) => Object.keys(x).length > 1, "Provide a correction");
const filters = z
  .strictObject({
    from: date.optional(),
    to: date.optional(),
    type: type.optional(),
    category: category.optional(),
  })
  .refine((x) => !x.from || !x.to || x.from <= x.to, "Invalid date range");
export const createValidation = { body: z.strictObject({ transcript }) };
export const voiceValidation = {
  params,
  body: z.strictObject({ transcript, version: version.optional() }),
};
export const actionValidation = {
  params,
  body: z.strictObject({ version: version.optional() }).optional(),
};
export const draftValidation = { params, body: correction };
export const transactionValidation = {
  params: z.strictObject({ transactionId: z.uuid() }),
  body: correction,
};
export const listValidation = { query: filters };
export type Filters = z.infer<typeof filters>;
export type Correction = z.infer<typeof correction>;
export type Entry = z.infer<typeof extracted>;
