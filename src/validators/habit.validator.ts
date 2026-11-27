import { z } from 'zod';

export const createHabitSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required').max(200),
    description: z.string().max(1000).optional().default(''),
    category: z.string().min(1, 'Category is required'),
    color: z.string().min(1, 'Color is required'),
    icon: z.string().min(1, 'Icon is required'),
    frequency: z.enum(['daily', 'weekdays', 'weekends', 'weekly']).default('daily'),
    reminderEnabled: z.boolean().default(false),
    reminderTime: z.string().optional().default(''),
  }),
});

export const updateHabitSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid habit ID format'),
  }),
  body: z.object({
    title: z.string().min(1).max(200).optional(),
    description: z.string().max(1000).optional(),
    category: z.string().min(1).optional(),
    color: z.string().min(1).optional(),
    icon: z.string().min(1).optional(),
    frequency: z.enum(['daily', 'weekdays', 'weekends', 'weekly']).optional(),
    reminderEnabled: z.boolean().optional(),
    reminderTime: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const habitIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid habit ID format'),
  }),
});
