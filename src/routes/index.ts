import { Router } from 'express';
import authRoutes from './auth.routes';
import habitRoutes from './habit.routes';
import logRoutes from './log.routes';
import profileRoutes from './profile.routes';
import socialRoutes from './social.routes';

const apiRouter = Router();

apiRouter.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

apiRouter.use('/auth', authRoutes);
apiRouter.use('/habits', habitRoutes);
apiRouter.use('/logs', logRoutes);
apiRouter.use('/profile', profileRoutes);
apiRouter.use('/social', socialRoutes);

export default apiRouter;
