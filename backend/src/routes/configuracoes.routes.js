import { Router } from 'express';
import * as controller from '../controllers/configuracoes.controller.js';
import { validar } from '../middlewares/validar.js';
import { exigirPapel } from '../middlewares/auth.js';
import { configuracaoBody } from '../validators/configuracao.validator.js';

const router = Router();

router.get('/', controller.obter);
router.put('/', exigirPapel('admin'), validar({ body: configuracaoBody }), controller.atualizar);

export default router;