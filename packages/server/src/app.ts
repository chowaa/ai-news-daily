import express from 'express';
import cors from 'cors';
import newsRouter from './routes/news.js';
import settingsRouter from './routes/settings.js';
import { globalErrorHandler, rateLimiter } from './middleware/error.js';

export function createApp(): express.Application {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Routes
  app.use('/api/news', rateLimiter, newsRouter);
  app.use('/api/settings', settingsRouter);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Global error handler (must be last)
  app.use(globalErrorHandler);

  return app;
}
