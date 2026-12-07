import { z } from 'zod';
import type { Request, Response, NextFunction } from 'express';
import { VALID_CATEGORIES, VALID_TIME_RANGES } from '../types/search';

export const searchQuerySchema = z.object({
  q: z
    .string({ error: 'Query is required' })
    .trim()
    .min(1, 'Query cannot be empty or whitespace only')
    .max(500, 'Query must be 500 characters or fewer')
    .refine((s) => !s.includes('\0'), 'Query contains invalid characters'),
  page: z.coerce.number().int().min(1, 'Page must be at least 1').max(50, 'Page must not exceed 50').default(1),
  category: z.enum(VALID_CATEGORIES).default('general'),
  safe: z.coerce
    .number()
    .int()
    .refine((n): n is 0 | 1 | 2 => n === 0 || n === 1 || n === 2, {
      message: 'Safe search must be 0, 1, or 2',
    })
    .default(1),
  time_range: z.enum(VALID_TIME_RANGES).default(''),
});

export const suggestionsQuerySchema = z.object({
  q: z
    .string({ error: 'Query is required' })
    .trim()
    .min(1, 'Query cannot be empty or whitespace only')
    .max(500, 'Query must be 500 characters or fewer'),
});

function formatError(err: z.ZodError): string {
  return err.issues[0]?.message ?? 'Invalid request';
}

export function validateSearch(req: Request, res: Response, next: NextFunction): void {
  const result = searchQuerySchema.safeParse(req.query);
  if (!result.success) {
    res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: formatError(result.error),
      status: 400,
    });
    return;
  }
  res.locals['search'] = result.data;
  next();
}

export function validateSuggestions(req: Request, res: Response, next: NextFunction): void {
  const result = suggestionsQuerySchema.safeParse(req.query);
  if (!result.success) {
    res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: formatError(result.error),
      status: 400,
    });
    return;
  }
  res.locals['suggestions'] = result.data;
  next();
}
