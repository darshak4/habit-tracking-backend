import { query } from '../config/database';
import { AppError } from '../middleware/errorHandler';

export interface CheckInRewardResult {
  xpEarned: number;
  pointsEarned: number;
  leveledUp: boolean;
  newLevel: number;
  currentXp: number;
  currentPoints: number;
}

export class GamificationService {
  static async awardXPAndPoints(userId: string, xpGained: number, pointsGained: number) {
    const profileRes = await query(
      'SELECT xp, level, points, badges FROM profiles WHERE user_id = $1',
      [userId]
    );

    if (profileRes.rows.length === 0) {
      throw new AppError('Profile not found', 404);
    }

    const profile = profileRes.rows[0];
    const newXp = (profile.xp || 0) + xpGained;
    const newPoints = (profile.points || 0) + pointsGained;
    const newLevel = Math.floor(newXp / 100) + 1;
    const leveledUp = newLevel > (profile.level || 1);

    const updateRes = await query(
      `UPDATE profiles
       SET xp = $1, level = $2, points = $3, updated_at = NOW()
       WHERE user_id = $4
       RETURNING xp, level, points, badges`,
      [newXp, newLevel, newPoints, userId]
    );

    return {
      stats: updateRes.rows[0],
      leveledUp,
    };
  }

  static async awardCheckInRewards(userId: string, streak: number): Promise<CheckInRewardResult> {
    let xpEarned = 10;
    let pointsEarned = 10;

    if (streak === 3) {
      xpEarned += 20;
      pointsEarned += 20;
    } else if (streak === 7) {
      xpEarned += 50;
      pointsEarned += 50;
    } else if (streak === 14) {
      xpEarned += 100;
      pointsEarned += 100;
    } else if (streak > 0 && streak % 30 === 0) {
      xpEarned += 200;
      pointsEarned += 200;
    }

    const { stats, leveledUp } = await this.awardXPAndPoints(userId, xpEarned, pointsEarned);

    return {
      xpEarned,
      pointsEarned,
      leveledUp,
      newLevel: stats.level,
      currentXp: stats.xp,
      currentPoints: stats.points,
    };
  }

  static async unlockBadge(userId: string, badgeId: string) {
    const profileRes = await query('SELECT badges FROM profiles WHERE user_id = $1', [userId]);
    if (profileRes.rows.length === 0) {
      throw new AppError('Profile not found', 404);
    }

    const currentBadges: string[] = profileRes.rows[0].badges || [];
    if (currentBadges.includes(badgeId)) {
      return { alreadyUnlocked: true, badges: currentBadges };
    }

    const updatedBadges = [...currentBadges, badgeId];

    await query(
      `UPDATE profiles
       SET badges = $1, updated_at = NOW()
       WHERE user_id = $2`,
      [updatedBadges, userId]
    );

    // Bonus for unlocking a badge: +50 XP, +50 Points
    await this.awardXPAndPoints(userId, 50, 50);

    return {
      alreadyUnlocked: false,
      unlockedBadge: badgeId,
      badges: updatedBadges,
    };
  }

  static async checkAchievements(userId: string) {
    // 1. Check total completions
    const totalCompletionsRes = await query(
      'SELECT COUNT(*) as count FROM habit_logs WHERE user_id = $1 AND completed = TRUE',
      [userId]
    );
    const totalCompletions = parseInt(totalCompletionsRes.rows[0].count, 10);

    // 2. Check active habits count
    const habitsRes = await query(
      'SELECT id, title, description FROM habits WHERE user_id = $1 AND is_active = TRUE',
      [userId]
    );
    const activeHabits = habitsRes.rows;

    // First Step badge
    if (totalCompletions >= 1) {
      await this.unlockBadge(userId, 'first_step');
    }

    // Consistency Master badge
    if (totalCompletions >= 50) {
      await this.unlockBadge(userId, 'consistency_master');
    }

    // Habit Collector badge
    if (activeHabits.length >= 5) {
      await this.unlockBadge(userId, 'habit_collector');
    }

    // AI Disciple badge
    const adoptedAiHabit = activeHabits.some(
      (h) => h.title.includes('🤖') || (h.description && h.description.includes('🤖'))
    );
    if (adoptedAiHabit) {
      await this.unlockBadge(userId, 'ai_disciple');
    }

    // Today completions
    const todayStr = new Date().toISOString().split('T')[0];
    const todayLogsRes = await query(
      'SELECT habit_id FROM habit_logs WHERE user_id = $1 AND date = $2 AND completed = TRUE',
      [userId, todayStr]
    );
    const todayHabitIds = new Set(todayLogsRes.rows.map((r) => r.habit_id));

    // Perfect Day badge (min 3 habits)
    if (
      activeHabits.length >= 3 &&
      activeHabits.every((h) => todayHabitIds.has(h.id))
    ) {
      await this.unlockBadge(userId, 'perfect_day');
    }

    const updatedProfile = await query('SELECT badges, xp, level, points FROM profiles WHERE user_id = $1', [userId]);
    return updatedProfile.rows[0];
  }
}
