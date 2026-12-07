import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { validateSuggestions } from '../middleware/validate';
import { fetchSuggestions } from '../services/searchService';
import type { ValidatedSuggestions } from '../types/search';

const router = Router();

router.get('/', validateSuggestions, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const { q } = res.locals['suggestions'] as ValidatedSuggestions;
    const suggestions = await fetchSuggestions(q);
    res.json({ query: q, suggestions });
  } catch (err) {
    next(err);
  }
});

export default router;
