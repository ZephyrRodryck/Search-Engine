import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { validateSearch } from '../middleware/validate';
import { executeSearch } from '../services/searchService';
import type { ValidatedSearch } from '../types/search';

const router = Router();

router.get('/', validateSearch, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const params = res.locals['search'] as ValidatedSearch;
    const results = await executeSearch(params);
    res.json(results);
  } catch (err) {
    next(err);
  }
});

export default router;
