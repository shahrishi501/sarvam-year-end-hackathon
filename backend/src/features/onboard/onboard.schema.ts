import { z } from "zod";
import { BusinessType } from "../../generated/prisma/enums.js";

export const categoryNameSchema = z
  .string()
  .trim()
  .overwrite((value) => value.replace(/\s+/gu, " "))
  .min(1)
  .max(100);

const languageCode = z.string().trim().min(2).max(35);

export const businessFieldsSchema = z.strictObject({
  name: z.string().trim().min(1).max(150),
  businessType: z.enum(BusinessType),
  description: z.string().trim().max(1000).optional(),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "PIN code must contain 6 digits")
    .optional(),
  categories: z
    .array(categoryNameSchema)
    .min(1)
    .max(100)
    .transform((categories) => {
      const seen = new Set<string>();
      return categories.filter((category) => {
        const key = category.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }),
  estimatedSkus: z.string().trim().min(1).max(50).optional(),
  spokenLanguage: languageCode,
  catalogLanguage: languageCode,
});

export const onboardSchema = businessFieldsSchema.extend({
  spokenLanguage: languageCode.default("hi-IN"),
  catalogLanguage: languageCode.default("en-IN"),
});

export type OnboardInput = z.infer<typeof onboardSchema>;

export const onboardValidation = { body: onboardSchema };
