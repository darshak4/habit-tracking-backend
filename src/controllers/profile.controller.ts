import { Request, Response, NextFunction } from 'express';
import { ProfileService } from '../services/profile.service';
import { sendSuccess } from '../utils/response';

export class ProfileController {
  static async getProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const profile = await ProfileService.getProfile(req.user!.userId);
      return sendSuccess(res, profile);
    } catch (err) {
      next(err);
    }
  }

  static async getPublicProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.params.userId as string;
      const profile = await ProfileService.getPublicProfile(userId);
      return sendSuccess(res, profile);
    } catch (err) {
      next(err);
    }
  }

  static async updateStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await ProfileService.updateStats(req.user!.userId, req.body);
      return sendSuccess(res, stats, 'Stats updated successfully');
    } catch (err) {
      next(err);
    }
  }

  static async unlockBadge(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ProfileService.unlockBadge(req.user!.userId, req.body.badgeId);
      return sendSuccess(res, result, 'Badge status updated');
    } catch (err) {
      next(err);
    }
  }

  static async checkAchievements(req: Request, res: Response, next: NextFunction) {
    try {
      const profile = await ProfileService.checkAchievements(req.user!.userId);
      return sendSuccess(res, profile, 'Achievements checked');
    } catch (err) {
      next(err);
    }
  }

  static async searchUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const emailQuery = (req.query.email as string) || '';
      const users = await ProfileService.searchUsers(emailQuery, req.user!.userId);
      return sendSuccess(res, users);
    } catch (err) {
      next(err);
    }
  }
}
