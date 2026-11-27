import { query } from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { GamificationService } from './gamification.service';

export interface CheckInDTO {
  habitId: string;
  date: string;
  note?: string;
}

export class LogService {
  private static formatLog(row: any) {
    return {
      id: row.id,
      habitId: row.habit_id,
      userId: row.user_id,
      date: typeof row.date === 'string' ? row.date : row.date.toISOString().split('T')[0],
      completed: row.completed,
      completedAt: row.completed_at,
      note: row.note || '',
    };
  }

  static async getLogs(userId: string, filters: { habitId?: string; startDate?: string; endDate?: string }) {
    let sql = 'SELECT * FROM habit_logs WHERE user_id = $1';
    const params: any[] = [userId];
    let idx = 2;

    if (filters.habitId) {
      sql += ` AND habit_id = $${idx++}`;
      params.push(filters.habitId);
    }
    if (filters.startDate) {
      sql += ` AND date >= $${idx++}`;
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      sql += ` AND date <= $${idx++}`;
      params.push(filters.endDate);
    }

    sql += ' ORDER BY date DESC, completed_at DESC';

    const res = await query(sql, params);
    return res.rows.map(this.formatLog);
  }

  static async checkIn(userId: string, data: CheckInDTO) {
    // Verify habit belongs to user
    const habitRes = await query('SELECT id, is_active FROM habits WHERE id = $1 AND user_id = $2', [
      data.habitId,
      userId,
    ]);
    if (habitRes.rows.length === 0) {
      throw new AppError('Habit not found', 404);
    }

    // Upsert into habit_logs
    const res = await query(
      `INSERT INTO habit_logs (habit_id, user_id, date, completed, completed_at, note)
       VALUES ($1, $2, $3, TRUE, NOW(), $4)
       ON CONFLICT (habit_id, date, user_id)
       DO UPDATE SET completed = TRUE, completed_at = NOW(), note = EXCLUDED.note
       RETURNING *`,
      [data.habitId, userId, data.date, data.note || '']
    );

    const log = this.formatLog(res.rows[0]);

    // Calculate habit streak to award gamification rewards
    const streak = await this.calculateStreak(userId, data.habitId);
    const reward = await GamificationService.awardCheckInRewards(userId, streak);

    return {
      log,
      reward,
      streak,
    };
  }

  static async unCheckIn(userId: string, habitId: string, date: string) {
    const res = await query(
      `DELETE FROM habit_logs
       WHERE user_id = $1 AND habit_id = $2 AND date = $3
       RETURNING id`,
      [userId, habitId, date]
    );

    return {
      success: true,
      removed: res.rowCount !== null && res.rowCount > 0,
    };
  }

  static async calculateStreak(userId: string, habitId: string): Promise<number> {
    const res = await query(
      `SELECT date FROM habit_logs
       WHERE user_id = $1 AND habit_id = $2 AND completed = TRUE
       ORDER BY date DESC`,
      [userId, habitId]
    );

    if (res.rows.length === 0) return 0;

    const dates = res.rows.map((r: any) =>
      typeof r.date === 'string' ? r.date : r.date.toISOString().split('T')[0]
    );

    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    // Must have completed today or yesterday to have an active streak
    if (!dates.includes(todayStr) && !dates.includes(yesterdayStr)) {
      return 0;
    }

    let streak = 0;
    let checkDate = dates.includes(todayStr) ? today : yesterday;

    while (true) {
      const checkStr = checkDate.toISOString().split('T')[0];
      if (dates.includes(checkStr)) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return streak;
  }

  static async getHabitStats(userId: string, habitId: string) {
    const streak = await this.calculateStreak(userId, habitId);

    // Get completions in the last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];

    const recentRes = await query(
      `SELECT date FROM habit_logs
       WHERE user_id = $1 AND habit_id = $2 AND completed = TRUE AND date >= $3`,
      [userId, habitId, sevenDaysAgoStr]
    );

    const completedDates = recentRes.rows.map((r: any) =>
      typeof r.date === 'string' ? r.date : r.date.toISOString().split('T')[0]
    );

    const weeklyCompletionRate = Math.round((completedDates.length / 7) * 100);

    return {
      streak,
      weeklyCompletionRate,
      completedLast7Days: completedDates,
    };
  }
}
