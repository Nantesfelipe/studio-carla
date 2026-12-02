import { Router } from 'express';
import * as controller from '../controllers/resumo.controller.js';

const router = Router();

router.get('/', controller.obter);

export default router;