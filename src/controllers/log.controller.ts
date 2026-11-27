import { Request, Response, NextFunction } from 'express';
import { LogService } from '../services/log.service';
import { sendSuccess } from '../utils/response';

export class LogController {
  static async getLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const { habitId, startDate, endDate } = req.query as {
        habitId?: string;
        startDate?: string;
        endDate?: string;
      };
      const logs = await LogService.getLogs(req.user!.userId, { habitId, startDate, endDate });
      return sendSuccess(res, logs);
    } catch (err) {
      next(err);
    }
  }

  static async checkIn(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await LogService.checkIn(req.user!.userId, req.body);
      return sendSuccess(res, result, 'Check-in recorded successfully');
    } catch (err) {
      next(err);
    }
  }

  static async unCheckIn(req: Request, res: Response, next: NextFunction) {
    try {
      const { habitId, date } = req.body;
      const result = await LogService.unCheckIn(req.user!.userId, habitId, date);
      return sendSuccess(res, result, 'Check-in removed successfully');
    } catch (err) {
      next(err);
    }
  }

  static async getHabitStats(req: Request, res: Response, next: NextFunction) {
    try {
      const habitId = req.params.habitId as string;
      const stats = await LogService.getHabitStats(req.user!.userId, habitId);
      return sendSuccess(res, stats);
    } catch (err) {
      next(err);
    }
  }
}
