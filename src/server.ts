import { createApp } from './app';
import { env } from './config/env';
import { pool, startDbKeepAlive, stopDbKeepAlive } from './config/database';
import { logger } from './utils/logger';

const startServer = async () => {
  try {
    // Check DB connection
    const client = await pool.connect();
    logger.info('✅ Database connected successfully');
    client.release();

    // Keep Aiven free DB active (pings every 5 minutes)
    startDbKeepAlive();
    logger.info('⏰ Database keep-alive ping scheduled (every 5 mins)');

    const app = createApp();

    const server = app.listen(env.PORT, () => {
      logger.info(`🚀 Server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
      logger.info(`📍 Base URL: http://localhost:${env.PORT}`);
      logger.info(`🩺 Health Check: http://localhost:${env.PORT}/api/health`);
    });

    // Graceful Shutdown
    const shutdown = async (signal: string) => {
      logger.info(`Received ${signal}. Starting graceful shutdown...`);
      stopDbKeepAlive();
      server.close(async () => {
        logger.info('HTTP server closed.');
        try {
          await pool.end();
          logger.info('PostgreSQL pool closed.');
          process.exit(0);
        } catch (err) {
          logger.error('Error closing database pool', err);
          process.exit(1);
        }
      });

      // Force shutdown after 10s if graceful fails
      setTimeout(() => {
        logger.error('Forceful shutdown triggered after timeout.');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
