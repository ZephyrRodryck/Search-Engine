import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

function requireInProd(key: string, fallback: string): string {
  const val = process.env[key];
  if (!val && process.env['NODE_ENV'] === 'production') {
    console.error(`[config] Missing required production env var: ${key}`);
    process.exit(1);
  }
  return val ?? fallback;
}

export const config = {
  port: parseInt(process.env['PORT'] ?? '3001', 10),
  nodeEnv: process.env['NODE_ENV'] ?? 'development',
  searxngInternalUrl: requireInProd('SEARXNG_INTERNAL_URL', 'http://localhost:8080'),
  // Optional: Basic Auth password for the SearXNG nginx gateway (production only).
  // Leave unset in local dev (SearXNG is bound to 127.0.0.1 and needs no auth).
  searxngApiKey: process.env['SEARXNG_API_KEY'] ?? '',
  frontendUrl: requireInProd('FRONTEND_URL', 'http://localhost:3000'),
  version: '1.0.0',
  rateLimit: {
    windowMs: parseInt(process.env['RATE_LIMIT_WINDOW_MS'] ?? '900000', 10),
    max: parseInt(process.env['RATE_LIMIT_MAX'] ?? '100', 10),
  },
  searxng: {
    timeoutMs: parseInt(process.env['SEARXNG_TIMEOUT_MS'] ?? '10000', 10),
    healthTimeoutMs: 3000,
    maxSuggestions: 10,
  },
} as const;
