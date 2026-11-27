import { Request, Response, NextFunction } from 'express';
import { SocialService } from '../services/social.service';
import { sendSuccess } from '../utils/response';

export class SocialController {
  static async getFriends(req: Request, res: Response, next: NextFunction) {
    try {
      const friends = await SocialService.getFriends(req.user!.userId);
      return sendSuccess(res, friends);
    } catch (err) {
      next(err);
    }
  }

  static async addFriend(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SocialService.addFriend(req.user!.userId, req.body.email);
      return sendSuccess(res, result.friend, result.message, 201);
    } catch (err) {
      next(err);
    }
  }

  static async removeFriend(req: Request, res: Response, next: NextFunction) {
    try {
      const friendId = req.params.friendId as string;
      await SocialService.removeFriend(req.user!.userId, friendId);
      return sendSuccess(res, null, 'Friend removed successfully');
    } catch (err) {
      next(err);
    }
  }

  static async getChallenges(req: Request, res: Response, next: NextFunction) {
    try {
      const challenges = await SocialService.getChallenges(req.user!.userId);
      return sendSuccess(res, challenges);
    } catch (err) {
      next(err);
    }
  }

  static async createChallenge(req: Request, res: Response, next: NextFunction) {
    try {
      const challenge = await SocialService.createChallenge(req.user!.userId, req.body);
      return sendSuccess(res, challenge, 'Challenge created successfully', 201);
    } catch (err) {
      next(err);
    }
  }

  static async joinChallenge(req: Request, res: Response, next: NextFunction) {
    try {
      const challengeId = req.params.id as string;
      const result = await SocialService.joinChallenge(req.user!.userId, challengeId);
      return sendSuccess(res, result, 'Joined challenge successfully');
    } catch (err) {
      next(err);
    }
  }

  static async updateChallengeProgress(req: Request, res: Response, next: NextFunction) {
    try {
      const challengeId = req.params.id as string;
      const result = await SocialService.updateChallengeProgress(
        req.user!.userId,
        challengeId,
        req.body.progress
      );
      return sendSuccess(res, result, 'Progress updated successfully');
    } catch (err) {
      next(err);
    }
  }

  static async getChallengeLeaderboard(req: Request, res: Response, next: NextFunction) {
    try {
      const challengeId = req.params.id as string;
      const leaderboard = await SocialService.getChallengeLeaderboard(challengeId);
      return sendSuccess(res, leaderboard);
    } catch (err) {
      next(err);
    }
  }
}
