import { z } from 'zod';

export const checkInSchema = z.object({
  body: z.object({
    habitId: z.string().uuid('Invalid habit ID format'),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD'),
    note: z.string().max(500).optional().default(''),
  }),
});

export const unCheckInSchema = z.object({
  body: z.object({
    habitId: z.string().uuid('Invalid habit ID format'),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD'),
  }),
});

export const getLogsQuerySchema = z.object({
  query: z.object({
    habitId: z.string().uuid().optional(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  }),
});
