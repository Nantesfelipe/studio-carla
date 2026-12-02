import { Router } from 'express';
import * as controller from '../controllers/clientes.controller.js';
import * as retornos from '../controllers/retornos.controller.js';
import { validar } from '../middlewares/validar.js';
import { idParams } from '../validators/comum.validator.js';
import { clienteBody, statusBody } from '../validators/cliente.validator.js';
import { retornoBody } from '../validators/retorno.validator.js';

const router = Router();

router.get('/', controller.listar);
router.get('/:id', validar({ params: idParams }), controller.obter);
router.post('/', validar({ body: clienteBody }), controller.criar);
router.put('/:id', validar({ params: idParams, body: clienteBody }), controller.atualizar);
router.patch('/:id/status', validar({ params: idParams, body: statusBody }), controller.definirStatus);

router.get('/:id/retornos', validar({ params: idParams }), retornos.listarDaCliente);
router.post('/:id/retornos', validar({ params: idParams, body: retornoBody }), retornos.criarParaCliente);

export default router;