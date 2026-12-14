import { Router } from 'express';
import { authRouter } from './authRoutes.js';
import { networkRouter } from './networkRoutes.js';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/', networkRouter);
