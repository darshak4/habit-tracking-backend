import { z } from 'zod';

export const addFriendSchema = z.object({
  body: z.object({
    email: z.string().email('Valid email is required'),
  }),
});

export const friendIdParamSchema = z.object({
  params: z.object({
    friendId: z.string().uuid('Invalid friend ID format'),
  }),
});

export const createChallengeSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required').max(200),
    description: z.string().max(1000).optional().default(''),
    category: z.string().min(1, 'Category is required'),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be YYYY-MM-DD'),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be YYYY-MM-DD'),
    targetDays: z.number().int().min(1),
  }),
});

export const challengeIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid challenge ID format'),
  }),
});

export const updateProgressSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid challenge ID format'),
  }),
  body: z.object({
    progress: z.number().int().min(0),
  }),
});
