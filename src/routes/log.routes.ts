import { Router } from 'express';
import { z } from 'zod';
import { LogController } from '../controllers/log.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  checkInSchema,
  unCheckInSchema,
  getLogsQuerySchema,
} from '../validators/log.validator';

const habitIdParamSchema = z.object({
  params: z.object({
    habitId: z.string().uuid('Invalid habit ID format'),
  }),
});

const router = Router();

router.use(authenticate);

router.get('/', validate(getLogsQuerySchema), LogController.getLogs);
router.post('/checkin', validate(checkInSchema), LogController.checkIn);
router.delete('/checkin', validate(unCheckInSchema), LogController.unCheckIn);
router.get('/stats/:habitId', validate(habitIdParamSchema), LogController.getHabitStats);

export default router;
