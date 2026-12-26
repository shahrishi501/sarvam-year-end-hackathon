import { z } from "zod";
import { businessFieldsSchema } from "../onboard/onboard.schema.js";

export const businessParamsSchema = z.strictObject({
  businessId: z.uuid(),
});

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

export const getBusinessValidation = { params: businessParamsSchema };
export const updateBusinessValidation = {
  params: businessParamsSchema,
  body: updateBusinessSchema,
};
