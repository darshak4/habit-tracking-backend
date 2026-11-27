import { query } from '../config/database';
import { AppError } from '../middleware/errorHandler';

export interface CreateHabitDTO {
  title: string;
  description?: string;
  category: string;
  color: string;
  icon: string;
  frequency?: string;
  reminderEnabled?: boolean;
  reminderTime?: string;
}

export interface UpdateHabitDTO {
  title?: string;
  description?: string;
  category?: string;
  color?: string;
  icon?: string;
  frequency?: string;
  reminderEnabled?: boolean;
  reminderTime?: string;
  isActive?: boolean;
}

export class HabitService {
  private static formatHabit(row: any) {
    return {
      id: row.id,
      userId: row.user_id,
      title: row.title,
      description: row.description || '',
      category: row.category,
      color: row.color,
      icon: row.icon,
      frequency: row.frequency,
      reminderEnabled: row.reminder_enabled,
      reminderTime: row.reminder_time || '',
      isActive: row.is_active,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  static async getHabits(userId: string) {
    const res = await query(
      `SELECT * FROM habits
       WHERE user_id = $1 AND is_active = TRUE
       ORDER BY created_at ASC`,
      [userId]
    );
    return res.rows.map(this.formatHabit);
  }

  static async getHabitById(id: string, userId: string) {
    const res = await query(
      `SELECT * FROM habits
       WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );
    if (res.rows.length === 0) {
      throw new AppError('Habit not found', 404);
    }
    return this.formatHabit(res.rows[0]);
  }

  static async createHabit(userId: string, data: CreateHabitDTO) {
    const res = await query(
      `INSERT INTO habits (
        user_id, title, description, category, color, icon, frequency,
        reminder_enabled, reminder_time
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *`,
      [
        userId,
        data.title,
        data.description || '',
        data.category,
        data.color,
        data.icon,
        data.frequency || 'daily',
        data.reminderEnabled || false,
        data.reminderTime || '',
      ]
    );
    return this.formatHabit(res.rows[0]);
  }

  static async updateHabit(id: string, userId: string, data: UpdateHabitDTO) {
    const habit = await this.getHabitById(id, userId);

    const updates: string[] = [];
    const params: any[] = [id, userId];
    let idx = 3;

    if (data.title !== undefined) {
      updates.push(`title = $${idx++}`);
      params.push(data.title);
    }
    if (data.description !== undefined) {
      updates.push(`description = $${idx++}`);
      params.push(data.description);
    }
    if (data.category !== undefined) {
      updates.push(`category = $${idx++}`);
      params.push(data.category);
    }
    if (data.color !== undefined) {
      updates.push(`color = $${idx++}`);
      params.push(data.color);
    }
    if (data.icon !== undefined) {
      updates.push(`icon = $${idx++}`);
      params.push(data.icon);
    }
    if (data.frequency !== undefined) {
      updates.push(`frequency = $${idx++}`);
      params.push(data.frequency);
    }
    if (data.reminderEnabled !== undefined) {
      updates.push(`reminder_enabled = $${idx++}`);
      params.push(data.reminderEnabled);
    }
    if (data.reminderTime !== undefined) {
      updates.push(`reminder_time = $${idx++}`);
      params.push(data.reminderTime);
    }
    if (data.isActive !== undefined) {
      updates.push(`is_active = $${idx++}`);
      params.push(data.isActive);
    }

    if (updates.length === 0) {
      return habit;
    }

    updates.push('updated_at = NOW()');

    const res = await query(
      `UPDATE habits
       SET ${updates.join(', ')}
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      params
    );

    return this.formatHabit(res.rows[0]);
  }

  static async deleteHabit(id: string, userId: string) {
    // Delete habit (logs will cascade delete due to DB FK constraint)
    const res = await query(
      `DELETE FROM habits
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, userId]
    );

    if (res.rowCount === 0) {
      throw new AppError('Habit not found or not authorized to delete', 404);
    }

    return { id };
  }
}
