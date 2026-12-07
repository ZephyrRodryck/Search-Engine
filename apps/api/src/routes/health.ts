import { Router } from 'express';
import { getProvider } from '../services/searchService';
import { config } from '../config';

const router = Router();

router.get('/', async (_req, res) => {
  const result = await getProvider().healthCheck();

  res.status(200).json({
    status: result.reachable ? 'ok' : 'degraded',
    searxng: result.reachable ? 'reachable' : 'unreachable',
    latency_ms: result.latency_ms,
    version: config.version,
  });
});

export default router;
