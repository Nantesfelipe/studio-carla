import { Router } from 'express';
import * as controller from '../controllers/whatsapp.controller.js';
import { exigirPapel } from '../middlewares/auth.js';

const router = Router();
router.use(exigirPapel('admin'));

router.get('/status', controller.status);
router.get('/qr', controller.qr);
router.post('/desconectar', controller.desconectar);

export default router;