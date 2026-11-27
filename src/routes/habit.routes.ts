import { Router } from 'express';
import { HabitController } from '../controllers/habit.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createHabitSchema,
  updateHabitSchema,
  habitIdParamSchema,
} from '../validators/habit.validator';

const router = Router();

router.use(authenticate);

router.get('/', HabitController.getHabits);
router.post('/', validate(createHabitSchema), HabitController.createHabit);
router.get('/:id', validate(habitIdParamSchema), HabitController.getHabitById);
router.patch('/:id', validate(updateHabitSchema), HabitController.updateHabit);
router.delete('/:id', validate(habitIdParamSchema), HabitController.deleteHabit);

export default router;
