import { Router } from 'express';
import * as controller from '../controllers/retornos.controller.js';
import { validar } from '../middlewares/validar.js';
import { idParams } from '../validators/comum.validator.js';
import { retornoBody, statusRetornoBody } from '../validators/retorno.validator.js';

const router = Router();

router.get('/', controller.listarPorPeriodo);
router.put('/:id', validar({ params: idParams, body: retornoBody }), controller.atualizar);
router.patch('/:id/status', validar({ params: idParams, body: statusRetornoBody }), controller.definirStatus);

export default router;