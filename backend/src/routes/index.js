import { Router } from 'express';
import { saude } from '../controllers/health.controller.js';
import { autenticar } from '../middlewares/auth.js';
import authRoutes from './auth.routes.js';
import servicosRoutes from './servicos.routes.js';

const router = Router();

router.get('/saude', saude);
router.use('/auth', authRoutes);
router.use('/servicos', autenticar, servicosRoutes);

export default router;