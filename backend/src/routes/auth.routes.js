import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as controller from '../controllers/auth.controller.js';
import { validar } from '../middlewares/validar.js';
import { autenticar } from '../middlewares/auth.js';
import { loginBody, senhaBody } from '../validators/auth.validator.js';

const router = Router();

const limitarLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { erro: 'Muitas tentativas. Tente novamente em alguns minutos.' },
});

router.post('/login', limitarLogin, validar({ body: loginBody }), controller.login);
router.post('/logout', controller.logout);
router.get('/eu', autenticar, controller.eu);
router.patch('/senha', autenticar, validar({ body: senhaBody }), controller.alterarSenha);

export default router;