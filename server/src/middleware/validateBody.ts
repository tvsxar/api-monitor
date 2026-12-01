import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../errors/appError.js';

export function validateBody(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) throw new AppError(400, result.error.issues[0].message);
    req.body = result.data;
    next();
  };
}
