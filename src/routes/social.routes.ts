import { Router } from 'express';
import { SocialController } from '../controllers/social.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  addFriendSchema,
  friendIdParamSchema,
  createChallengeSchema,
  challengeIdParamSchema,
  updateProgressSchema,
} from '../validators/social.validator';

const router = Router();

router.use(authenticate);

// Friendships
router.get('/friends', SocialController.getFriends);
router.post('/friends', validate(addFriendSchema), SocialController.addFriend);
router.delete('/friends/:friendId', validate(friendIdParamSchema), SocialController.removeFriend);

// Challenges
router.get('/challenges', SocialController.getChallenges);
router.post('/challenges', validate(createChallengeSchema), SocialController.createChallenge);
router.post('/challenges/:id/join', validate(challengeIdParamSchema), SocialController.joinChallenge);
router.patch(
  '/challenges/:id/progress',
  validate(updateProgressSchema),
  SocialController.updateChallengeProgress
);
router.get(
  '/challenges/:id/leaderboard',
  validate(challengeIdParamSchema),
  SocialController.getChallengeLeaderboard
);

export default router;
