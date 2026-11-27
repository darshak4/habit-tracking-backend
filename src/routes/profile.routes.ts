import { Router } from 'express';
import { ProfileController } from '../controllers/profile.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  updateStatsSchema,
  unlockBadgeSchema,
  userIdParamSchema,
} from '../validators/profile.validator';

const router = Router();

router.use(authenticate);

router.get('/', ProfileController.getProfile);
router.get('/search', ProfileController.searchUsers);
router.get('/:userId', validate(userIdParamSchema), ProfileController.getPublicProfile);
router.patch('/stats', validate(updateStatsSchema), ProfileController.updateStats);
router.post('/badges', validate(unlockBadgeSchema), ProfileController.unlockBadge);
router.post('/check-achievements', ProfileController.checkAchievements);

export default router;
