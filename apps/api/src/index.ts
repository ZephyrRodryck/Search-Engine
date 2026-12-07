import app from './app';
import { config } from './config';

const server = app.listen(config.port, () => {
  console.log(`[api] running on port ${config.port} (${config.nodeEnv})`);
  console.log(`[api] SearXNG: ${config.searxngInternalUrl}`);
  console.log(`[api] CORS origin: ${config.frontendUrl}`);
});

function shutdown(signal: string) {
  console.log(`[api] ${signal} received — shutting down gracefully`);
  server.close(() => {
    console.log('[api] closed');
    process.exit(0);
  });
  // Force-exit after 10s if connections hang
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
