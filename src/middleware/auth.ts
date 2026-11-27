import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, TokenPayload } from '../utils/jwt';
import { AppError } from './errorHandler';
import { query } from '../config/database';

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication token missing or invalid', 401);
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new AppError('Authentication token missing', 401);
    }

    const payload = verifyAccessToken(token);

    // Verify that user still exists in database
    const userRes = await query('SELECT id, email FROM users WHERE id = $1', [payload.userId]);
    if (userRes.rows.length === 0) {
      throw new AppError('User belonging to this token no longer exists', 401);
    }

    req.user = payload;
    next();
  } catch (error) {
    next(error);
  }
};
