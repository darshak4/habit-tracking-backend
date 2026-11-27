import { Request, Response, NextFunction } from 'express';
import { HabitService } from '../services/habit.service';
import { sendSuccess } from '../utils/response';

export class HabitController {
  static async getHabits(req: Request, res: Response, next: NextFunction) {
    try {
      const habits = await HabitService.getHabits(req.user!.userId);
      return sendSuccess(res, habits);
    } catch (err) {
      next(err);
    }
  }

  static async getHabitById(req: Request, res: Response, next: NextFunction) {
    try {
      const habitId = req.params.id as string;
      const habit = await HabitService.getHabitById(habitId, req.user!.userId);
      return sendSuccess(res, habit);
    } catch (err) {
      next(err);
    }
  }

  static async createHabit(req: Request, res: Response, next: NextFunction) {
    try {
      const habit = await HabitService.createHabit(req.user!.userId, req.body);
      return sendSuccess(res, habit, 'Habit created successfully', 201);
    } catch (err) {
      next(err);
    }
  }

  static async updateHabit(req: Request, res: Response, next: NextFunction) {
    try {
      const habitId = req.params.id as string;
      const habit = await HabitService.updateHabit(habitId, req.user!.userId, req.body);
      return sendSuccess(res, habit, 'Habit updated successfully');
    } catch (err) {
      next(err);
    }
  }

  static async deleteHabit(req: Request, res: Response, next: NextFunction) {
    try {
      const habitId = req.params.id as string;
      const result = await HabitService.deleteHabit(habitId, req.user!.userId);
      return sendSuccess(res, result, 'Habit deleted successfully');
    } catch (err) {
      next(err);
    }
  }
}
