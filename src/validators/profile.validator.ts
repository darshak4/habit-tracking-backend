import { z } from 'zod';

export const updateStatsSchema = z.object({
  body: z.object({
    xp: z.number().int().min(0),
    level: z.number().int().min(1),
    points: z.number().int().min(0),
  }),
});

export const unlockBadgeSchema = z.object({
  body: z.object({
    badgeId: z.string().min(1, 'Badge ID is required'),
  }),
});

export const userIdParamSchema = z.object({
  params: z.object({
    userId: z.string().uuid('Invalid user ID format'),
  }),
});
