import { query, getClient } from '../config/database';
import { AppError } from '../middleware/errorHandler';

export interface CreateChallengeDTO {
  title: string;
  description?: string;
  category: string;
  startDate: string;
  endDate: string;
  targetDays: number;
}

export class SocialService {
  static async getFriends(userId: string) {
    const res = await query(
      `SELECT
          CASE WHEN f.user_id = $1 THEN f.friend_id ELSE f.user_id END as id,
          u.name, u.email,
          p.xp, p.level, p.points, p.badges, p.avatar_url
       FROM friendships f
       JOIN users u ON u.id = (CASE WHEN f.user_id = $1 THEN f.friend_id ELSE f.user_id END)
       JOIN profiles p ON p.user_id = u.id
       WHERE (f.user_id = $1 OR f.friend_id = $1) AND f.status = 'accepted'
       ORDER BY p.points DESC`,
      [userId]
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

  static async addFriend(userId: string, friendEmail: string) {
    const cleanEmail = friendEmail.trim().toLowerCase();

    // Check if user exists
    const userRes = await query('SELECT id, name FROM users WHERE email = $1', [cleanEmail]);
    if (userRes.rows.length === 0) {
      throw new AppError('User not found with this email', 404);
    }

    const friend = userRes.rows[0];
    if (friend.id === userId) {
      throw new AppError('You cannot add yourself as a friend', 400);
    }

    // Check if already friends
    const existing = await query(
      `SELECT id FROM friendships
       WHERE (user_id = $1 AND friend_id = $2)
          OR (user_id = $2 AND friend_id = $1)`,
      [userId, friend.id]
    );

    if (existing.rows.length > 0) {
      throw new AppError('You are already friends with this user', 409);
    }

    // Insert friendship
    await query(
      `INSERT INTO friendships (user_id, friend_id, status)
       VALUES ($1, $2, 'accepted')`,
      [userId, friend.id]
    );

    return {
      message: `Successfully added ${friend.name} as a friend`,
      friend: {
        id: friend.id,
        name: friend.name,
        email: cleanEmail,
      },
    };
  }

  static async removeFriend(userId: string, friendId: string) {
    const res = await query(
      `DELETE FROM friendships
       WHERE (user_id = $1 AND friend_id = $2)
          OR (user_id = $2 AND friend_id = $1)
       RETURNING id`,
      [userId, friendId]
    );

    if (res.rowCount === 0) {
      throw new AppError('Friendship not found', 404);
    }

    return { success: true };
  }

  static async getChallenges(userId: string) {
    const res = await query(
      `SELECT
          c.id, c.creator_id, c.title, c.description, c.category,
          c.start_date, c.end_date, c.target_days, c.is_preset, c.created_at,
          COUNT(cp.user_id)::integer as participants_count,
          EXISTS(
            SELECT 1 FROM challenge_participants
            WHERE challenge_id = c.id AND user_id = $1
          ) as is_joined,
          (
            SELECT progress FROM challenge_participants
            WHERE challenge_id = c.id AND user_id = $1
          ) as user_progress
       FROM challenges c
       LEFT JOIN challenge_participants cp ON cp.challenge_id = c.id
       GROUP BY c.id
       ORDER BY c.is_preset DESC, c.created_at DESC`,
      [userId]
    );

    return res.rows.map((row) => ({
      id: row.id,
      creatorId: row.creator_id,
      title: row.title,
      description: row.description || '',
      category: row.category,
      startDate: typeof row.start_date === 'string' ? row.start_date : row.start_date.toISOString().split('T')[0],
      endDate: typeof row.end_date === 'string' ? row.end_date : row.end_date.toISOString().split('T')[0],
      targetDays: row.target_days,
      isPreset: row.is_preset,
      createdAt: row.created_at,
      participantsCount: row.participants_count || 0,
      isJoined: row.is_joined,
      userProgress: row.user_progress ?? 0,
    }));
  }

  static async createChallenge(userId: string, data: CreateChallengeDTO) {
    const client = await getClient();
    try {
      await client.query('BEGIN');

      const challengeRes = await client.query(
        `INSERT INTO challenges (
          creator_id, title, description, category, start_date, end_date, target_days
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *`,
        [
          userId,
          data.title.startsWith('🏆') ? data.title : `🏆 ${data.title}`,
          data.description || '',
          data.category,
          data.startDate,
          data.endDate,
          data.targetDays,
        ]
      );
      const challenge = challengeRes.rows[0];

      // Automatically join creator to the challenge
      await client.query(
        `INSERT INTO challenge_participants (challenge_id, user_id, progress)
         VALUES ($1, $2, 0)`,
        [challenge.id, userId]
      );

      await client.query('COMMIT');

      return {
        id: challenge.id,
        creatorId: challenge.creator_id,
        title: challenge.title,
        description: challenge.description || '',
        category: challenge.category,
        startDate: challenge.start_date,
        endDate: challenge.end_date,
        targetDays: challenge.target_days,
        createdAt: challenge.created_at,
        isJoined: true,
        userProgress: 0,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  static async joinChallenge(userId: string, challengeId: string) {
    const challengeRes = await query('SELECT id FROM challenges WHERE id = $1', [challengeId]);
    if (challengeRes.rows.length === 0) {
      throw new AppError('Challenge not found', 404);
    }

    await query(
      `INSERT INTO challenge_participants (challenge_id, user_id, progress)
       VALUES ($1, $2, 0)
       ON CONFLICT (challenge_id, user_id) DO NOTHING`,
      [challengeId, userId]
    );

    return { success: true };
  }

  static async updateChallengeProgress(userId: string, challengeId: string, progress: number) {
    const res = await query(
      `UPDATE challenge_participants
       SET progress = $1
       WHERE challenge_id = $2 AND user_id = $3
       RETURNING progress`,
      [progress, challengeId, userId]
    );

    if (res.rowCount === 0) {
      throw new AppError('You have not joined this challenge', 400);
    }

    return { success: true, progress: res.rows[0].progress };
  }

  static async getChallengeLeaderboard(challengeId: string) {
    const res = await query(
      `SELECT
          cp.challenge_id, cp.user_id, cp.progress, cp.joined_at,
          u.name as user_name,
          p.level as user_level, p.xp as user_xp
       FROM challenge_participants cp
       JOIN users u ON u.id = cp.user_id
       JOIN profiles p ON p.user_id = u.id
       WHERE cp.challenge_id = $1
       ORDER BY cp.progress DESC, p.level DESC`,
      [challengeId]
    );

    return res.rows.map((row) => ({
      challengeId: row.challenge_id,
      userId: row.user_id,
      userName: row.user_name,
      userLevel: row.user_level || 1,
      userXp: row.user_xp || 0,
      progress: row.progress || 0,
      joinedAt: row.joined_at,
    }));
  }
}
