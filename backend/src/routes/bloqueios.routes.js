import { Router } from 'express';
import * as controller from '../controllers/bloqueios.controller.js';
import * as agendamentosController from '../controllers/agendamentos.controller.js';
import { validar } from '../middlewares/validar.js';
import { exigirPapel } from '../middlewares/auth.js';
import { idParams } from '../validators/comum.validator.js';
import { bloqueioBody } from '../validators/bloqueio.validator.js';

const router = Router();
const soAdmin = exigirPapel('admin');

router.get('/', controller.listar);
router.get('/:id', validar({ params: idParams }), controller.obter);
router.post('/', soAdmin, validar({ body: bloqueioBody }), controller.criar);
router.put('/:id', soAdmin, validar({ params: idParams, body: bloqueioBody }), controller.atualizar);
router.delete('/:id', soAdmin, validar({ params: idParams }), controller.remover);
router.get('/:id/agendamentos', validar({ params: idParams }), agendamentosController.sobBloqueio);

export default router;