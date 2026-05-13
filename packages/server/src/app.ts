import express from 'express';
import cors from 'cors';
import newsRouter from './routes/news.js';
import settingsRouter from './routes/settings.js';
import { globalErrorHandler } from './middleware/error.js';
import { logger } from './utils/logger.js';

export function createApp(): express.Application {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Request logging
  app.use((req, _res, next) => {
    const query = Object.keys(req.query).length > 0 ? JSON.stringify(req.query) : '';
    logger.info(`${req.method} ${req.path}${query ? ' ' + query : ''}`);
    next();
  });

  // Routes
  app.use('/api/news', newsRouter);
  app.use('/api/settings', settingsRouter);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Global error handler (must be last)
  app.use(globalErrorHandler);

  return app;
}
