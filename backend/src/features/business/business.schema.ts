import { z } from "zod";
import {
  businessFieldsSchema,
  categoryNameSchema,
} from "../onboard/onboard.schema.js";

export const updateBusinessSchema = businessFieldsSchema
  .partial()
  .extend({
    description: businessFieldsSchema.shape.description.nullable(),
    pincode: businessFieldsSchema.shape.pincode.nullable(),
    estimatedSkus: businessFieldsSchema.shape.estimatedSkus.nullable(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one business field must be provided",
  });

export type UpdateBusinessInput = z.infer<typeof updateBusinessSchema>;

export const updateBusinessValidation = {
  body: updateBusinessSchema,
};

export const renameCategoryValidation = {
  params: z.strictObject({ categoryId: z.uuid() }),
  body: z.strictObject({ name: categoryNameSchema }),
};
