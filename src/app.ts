import express, { Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { env } from './config/env';
import { logger } from './utils/logger';
import { generalLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';
import apiRouter from './routes';
import { sendError } from './utils/response';

export const createApp = (): Express => {
  const app = express();

  // Trust proxy for reverse proxies (Nginx/AWS ALB/Cloudflare)
  app.set('trust proxy', 1);

  // Security Headers
  app.use(helmet());

  // CORS Configuration
  app.use(
    cors({
      origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(','),
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // Body parser
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // HTTP Request Logging
  const morganFormat = env.NODE_ENV === 'production' ? 'combined' : 'dev';
  app.use(
    morgan(morganFormat, {
      stream: {
        write: (message: string) => logger.info(message.trim()),
      },
    })
  );

  // Apply general rate limiter
  app.use(generalLimiter);

  // Health check at root as well for cloud providers
  app.get('/', (req, res) => {
    res.status(200).json({
      name: 'Habit Tracking API',
      version: '1.0.0',
      status: 'active',
    });
  });

  // Mount API Router
  app.use('/api', apiRouter);

  // Handle 404
  app.use((req, res) => {
    sendError(res, `Route ${req.method} ${req.originalUrl} not found`, 404);
  });

  // Centralized Error Handling
  app.use(errorHandler);

  return app;
};
