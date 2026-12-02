import { Router } from 'express';
import * as controller from '../controllers/agendamentos.controller.js';
import * as lembretesController from '../controllers/lembretes.controller.js';
import { validar } from '../middlewares/validar.js';
import { exigirPapel } from '../middlewares/auth.js';
import {
  agendamentoBody, idParams, remarcarBody, statusAgendamentoBody, retornoVinculoBody,
} from '../validators/agendamento.validator.js';
import {
  horarioLembreteBody, mensagemLembreteBody, ativoLembreteBody,
} from '../validators/lembrete.validator.js';

const router = Router();

router.get('/', controller.listar);
router.get('/:id', validar({ params: idParams }), controller.buscar);
router.post('/', validar({ body: agendamentoBody }), controller.criar);
router.put('/:id', validar({ params: idParams, body: remarcarBody }), controller.remarcar);
router.patch('/:id/status', validar({ params: idParams, body: statusAgendamentoBody }), controller.mudarStatus);
router.put('/:id/retorno', validar({ params: idParams, body: retornoVinculoBody }), controller.vincularRetorno);
router.delete('/:id/retorno', validar({ params: idParams }), controller.desvincularRetorno);

router.get('/:id/lembrete', validar({ params: idParams }), lembretesController.obter);
router.put('/:id/lembrete', exigirPapel('admin'),
  validar({ params: idParams, body: horarioLembreteBody }), lembretesController.alterarHorario);
router.put('/:id/lembrete/mensagem', exigirPapel('admin'),
  validar({ params: idParams, body: mensagemLembreteBody }), lembretesController.alterarMensagem);
router.patch('/:id/lembrete', exigirPapel('admin'),
  validar({ params: idParams, body: ativoLembreteBody }), lembretesController.definirAtivo);

export default router;