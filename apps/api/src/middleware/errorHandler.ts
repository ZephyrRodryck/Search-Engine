import type { Request, Response, NextFunction } from 'express';
import { AxiosError } from 'axios';
import { config } from '../config';

export interface AppError extends Error {
  status?: number;
  code?: string;
}

// 4-parameter signature is required for Express to treat this as an error handler
export function errorHandler(err: AppError, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AxiosError) {
    if (err.code === 'ECONNABORTED' || err.code === 'ERR_CANCELED' || err.code === 'ETIMEDOUT') {
      res.status(503).json({
        error: 'SEARCH_PROVIDER_TIMEOUT',
        message: 'Search provider did not respond in time',
        status: 503,
      });
      return;
    }

    if (!err.response) {
      res.status(503).json({
        error: 'SEARCH_PROVIDER_UNAVAILABLE',
        message: 'Search provider is unavailable',
        status: 503,
      });
      return;
    }

    if (err.response.status >= 500) {
      res.status(503).json({
        error: 'SEARCH_PROVIDER_ERROR',
        message: 'Search provider returned an error',
        status: 503,
      });
      return;
    }

    res.status(502).json({
      error: 'INVALID_PROVIDER_RESPONSE',
      message: 'Search provider returned an unexpected response',
      status: 502,
    });
    return;
  }

  const status = err.status ?? 500;
  // Never expose internals in production
  const message =
    config.nodeEnv === 'production' && status === 500
      ? 'An unexpected error occurred'
      : (err.message ?? 'An unexpected error occurred');

  res.status(status).json({
    error: err.code ?? 'INTERNAL_SERVER_ERROR',
    message,
    status,
  });
}
