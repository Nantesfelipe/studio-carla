import { Router } from 'express';
import * as controller from '../controllers/servicos.controller.js';
import { validar } from '../middlewares/validar.js';
import { exigirPapel } from '../middlewares/auth.js';
import { idParams, servicoBody, ativoBody } from '../validators/servico.validator.js';

const router = Router();
const soAdmin = exigirPapel('admin');

router.get('/', controller.listar);
router.get('/:id', validar({ params: idParams }), controller.obter);
router.post('/', soAdmin, validar({ body: servicoBody }), controller.criar);
router.put('/:id', soAdmin, validar({ params: idParams, body: servicoBody }), controller.atualizar);
router.patch('/:id/ativo', soAdmin, validar({ params: idParams, body: ativoBody }), controller.definirAtivo);

export default router;