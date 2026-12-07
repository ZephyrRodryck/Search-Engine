import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import compression from 'compression';
import { config } from './config';
import healthRouter from './routes/health';
import searchRouter from './routes/search';
import suggestionsRouter from './routes/suggestions';
import { errorHandler } from './middleware/errorHandler';

const app = express();

app.set('trust proxy', 1);
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use(compression());
app.use(express.json({ limit: '10kb' }));

app.use(
  cors({
    origin: config.frontendUrl,
    methods: ['GET'],
    allowedHeaders: ['Content-Type'],
  }),
);

const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'TOO_MANY_REQUESTS', message: 'Too many requests, please try again later', status: 429 },
});
app.use('/api', limiter);

app.use('/api/health', healthRouter);
app.use('/api/search', searchRouter);
app.use('/api/suggestions', suggestionsRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'NOT_FOUND', message: 'Route not found', status: 404 });
});

app.use(errorHandler);

export default app;
