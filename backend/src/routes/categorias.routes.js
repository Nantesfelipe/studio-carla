import { Router } from 'express';
import * as controller from '../controllers/categorias.controller.js';
import { validar } from '../middlewares/validar.js';
import { exigirPapel } from '../middlewares/auth.js';
import { idParams } from '../validators/comum.validator.js';
import { categoriaBody, ativaBody } from '../validators/categoria.validator.js';

const router = Router();
const soAdmin = exigirPapel('admin');

router.get('/', controller.listar);
router.get('/:id', validar({ params: idParams }), controller.obter);
router.post('/', soAdmin, validar({ body: categoriaBody }), controller.criar);
router.put('/:id', soAdmin, validar({ params: idParams, body: categoriaBody }), controller.atualizar);
router.patch('/:id/ativa', soAdmin, validar({ params: idParams, body: ativaBody }), controller.definirAtiva);

export default router;