import { query } from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { GamificationService } from './gamification.service';

export class ProfileService {
  static async getProfile(userId: string) {
    const res = await query(
      `SELECT u.id, u.name, u.email, u.created_at,
              p.xp, p.level, p.points, p.badges, p.avatar_url, p.bio
       FROM users u
       JOIN profiles p ON p.user_id = u.id
       WHERE u.id = $1`,
      [userId]
    );

    if (res.rows.length === 0) {
      throw new AppError('Profile not found', 404);
    }

    const row = res.rows[0];
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      createdAt: row.created_at,
      xp: row.xp || 0,
      level: row.level || 1,
      points: row.points || 0,
      badges: row.badges || [],
      avatarUrl: row.avatar_url,
      bio: row.bio,
    };
  }

  static async getPublicProfile(targetUserId: string) {
    const res = await query(
      `SELECT u.id, u.name, u.email,
              p.xp, p.level, p.points, p.badges, p.avatar_url, p.bio
       FROM users u
       JOIN profiles p ON p.user_id = u.id
       WHERE u.id = $1`,
      [targetUserId]
    );

    if (res.rows.length === 0) {
      throw new AppError('User not found', 404);
    }

    const row = res.rows[0];
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      xp: row.xp || 0,
      level: row.level || 1,
      points: row.points || 0,
      badges: row.badges || [],
      avatarUrl: row.avatar_url,
      bio: row.bio,
    };
  }

  static async updateStats(userId: string, data: { xp: number; level: number; points: number }) {
    const res = await query(
      `UPDATE profiles
       SET xp = $1, level = $2, points = $3, updated_at = NOW()
       WHERE user_id = $4
       RETURNING xp, level, points, badges`,
      [data.xp, data.level, data.points, userId]
    );

    if (res.rows.length === 0) {
      throw new AppError('Profile not found', 404);
    }

    return res.rows[0];
  }

  static async unlockBadge(userId: string, badgeId: string) {
    return GamificationService.unlockBadge(userId, badgeId);
  }

  static async checkAchievements(userId: string) {
    return GamificationService.checkAchievements(userId);
  }

  static async searchUsers(searchEmail: string, currentUserId: string) {
    const res = await query(
      `SELECT u.id, u.name, u.email,
              p.xp, p.level, p.points, p.badges, p.avatar_url
       FROM users u
       JOIN profiles p ON p.user_id = u.id
       WHERE u.email ILIKE $1 AND u.id != $2
       LIMIT 10`,
      [`%${searchEmail.trim()}%`, currentUserId]
    );

    return res.rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      xp: row.xp || 0,
      level: row.level || 1,
      points: row.points || 0,
      badges: row.badges || [],
      avatarUrl: row.avatar_url,
    }));
  }
}
