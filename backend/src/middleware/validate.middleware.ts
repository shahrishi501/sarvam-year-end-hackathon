import type { RequestHandler } from "express";
import { z } from "zod";

type RequestSchemas = Partial<Record<"body" | "params" | "query", z.ZodType>>;

export type ValidatedData<S extends RequestSchemas> = {
  [K in keyof S]: S[K] extends z.ZodType ? z.output<S[K]> : never;
};

export type ValidatedLocals<S extends RequestSchemas> = {
  validated: ValidatedData<S>;
  requestId?: string;
};

export function validate<S extends RequestSchemas>(schemas: S): RequestHandler {
  const shape: Record<string, z.ZodType> = {};
  for (const key of ["body", "params", "query"] as const) {
    const field = schemas[key];
    if (field) shape[key] = field;
  }
  const schema = z.object(shape);
  return async (req, res, next) => {
    const validated = await schema.parseAsync({
      body: req.body,
      params: req.params,
      query: req.query,
    });
    res.locals.validated = validated;
    next();
  };
}
