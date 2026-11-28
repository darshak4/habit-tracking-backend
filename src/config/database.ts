import { Pool, PoolConfig, QueryResult, QueryResultRow } from 'pg';
import { env } from './env';
import { logger } from '../utils/logger';

const poolConfig: PoolConfig = {
  connectionString: env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
};

if (env.DATABASE_SSL || env.DATABASE_URL.includes('sslmode=require') || env.NODE_ENV === 'production') {
  poolConfig.ssl = {
    rejectUnauthorized: false,
  };
}

export const pool = new Pool(poolConfig);

pool.on('connect', () => {
  logger.debug('Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  logger.error('Unexpected error on idle PostgreSQL client', err);
});

export const query = async <T extends QueryResultRow = any>(
  text: string,
  params?: any[]
): Promise<QueryResult<T>> => {
  const start = Date.now();
  try {
    const res = await pool.query<T>(text, params);
    const duration = Date.now() - start;
    logger.debug(`Executed query: ${text.slice(0, 100)}... [${duration}ms] rows=${res.rowCount}`);
    return res;
  } catch (error) {
    logger.error(`Database query failed: ${text}`, { params, error });
    throw error;
  }
};

export const getClient = async () => {
  const client = await pool.connect();
  return client;
};

let keepAliveTimer: NodeJS.Timeout | null = null;

export const startDbKeepAlive = (intervalMs = 0.1 * 60 * 1000) => {
  if (keepAliveTimer) return;

  keepAliveTimer = setInterval(async () => {
    try {
      await pool.query('SELECT 1;');
      logger.info('⏰ Aiven DB keep-alive ping successful');
    } catch (err: any) {
      logger.warn(`Aiven DB keep-alive ping failed: ${err.message}`);
    }
  }, intervalMs);

  // Allow Node process to exit without waiting for this timer
  keepAliveTimer.unref();
};

export const stopDbKeepAlive = () => {
  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }
};
