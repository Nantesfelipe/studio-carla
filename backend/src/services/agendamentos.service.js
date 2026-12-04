import * as repo from '../repositories/agendamentos.repository.js';
import * as clientesRepo from '../repositories/clientes.repository.js';
import * as lembretes from './lembretes.service.js';
import { AppError } from '../utils/AppError.js';

const DIA_MS = 24 * 60 * 60 * 1000;
const EDITAVEIS = ['agendado', 'confirmado'];
const TRANSICOES = {
  agendado: ['confirmado', 'concluido', 'cancelado', 'faltou'],
  confirmado: ['agendado', 'concluido', 'cancelado', 'faltou'],
  concluido: [],
  faltou: [],
  cancelado: [],
};

async function validarServicos(ids) {
  const servicos = await repo.buscarServicos(ids);
  if (servicos.length !== ids.length) {
    throw new AppError('Um ou mais serviços não existem', 400);
  }
  const inativos = servicos.filter((s) => !s.ativo).map((s) => s.nome);
  if (inativos.length) throw new AppError(`Serviço inativo: ${inativos.join(', ')}`, 400);

  const semConfig = servicos.filter((s) => !s.configurado).map((s) => s.nome);
  if (semConfig.length) {
    throw new AppError(`Defina preço e duração na página Serviços: ${semConfig.join(', ')}`, 400);
  }
  if (servicos.every((s) => s.eh_adicional)) {
    throw new AppError('Inclua ao menos um serviço principal (adicional não vai sozinho)', 400);
  }
  return servicos;
}

async function checarBloqueios(inicio, fim, fuso, forcar, usuario) {
  const bloqueios = await repo.bloqueiosNoPeriodo(inicio, fim, fuso);
  if (!bloqueios.length) return;
  if (!forcar) {
    const motivos = bloqueios.map((b) => b.motivo).join(', ');
    throw new AppError(
      `Horário bloqueado (${motivos}). A administradora pode confirmar com forcar_bloqueio.`,
      409
    );
  }
  if (usuario.papel !== 'admin') {
    throw new AppError('Somente a administradora pode agendar sobre um bloqueio', 403);
  }
}

function traduzirConflito(erro) {
  if (erro.code === '23P01') return new AppError('Já existe um agendamento neste horário', 409);
  return erro;
}

export async function buscar(id) {
  const agendamento = await repo.buscarPorId(id);
  if (!agendamento) throw new AppError('Agendamento não encontrado', 404);
  return agendamento;
}

export async function listar(filtros) {
  if (filtros.de && filtros.ate) {
    if (filtros.ate < filtros.de) throw new AppError('"ate" deve ser igual ou posterior a "de"', 400);
    const dias = (Date.parse(filtros.ate) - Date.parse(filtros.de)) / DIA_MS;
    if (dias > 62) throw new AppError('O período máximo é de 62 dias', 400);
  }
  return repo.listar(filtros);
}

export async function criar(dados, usuario) {
  // Cliente existente (cliente_id) ou cadastro rápido só com o nome (cliente_novo).
  if (dados.cliente_id !== undefined) {
    const cliente = await repo.buscarCliente(dados.cliente_id);
    if (!cliente) throw new AppError('Cliente não encontrada', 404);
    if (cliente.status === 'inativa') throw new AppError('Cliente inativa', 409);
  }

  const servicos = await validarServicos(dados.servicos);
  const minutos = servicos.reduce((soma, s) => soma + s.duracao_min, 0);
  const { inicio, fim, fuso } = await repo.calcularPeriodo(dados.data, dados.hora, minutos);
  await checarBloqueios(inicio, fim, fuso, dados.forcar_bloqueio, usuario);

  // Tudo já foi validado: só agora a cliente rápida é criada, para não deixar cadastros soltos.
  let clienteId = dados.cliente_id;
  const criouCliente = dados.cliente_novo !== undefined;
  if (criouCliente) {
    const nova = await clientesRepo.criar({
      nome: dados.cliente_novo.nome,
      telefone: dados.cliente_novo.telefone,
      data_nascimento: null,
      alergias_obs: null,
      observacoes: null,
      consentimento_whatsapp: true,
    });
    clienteId = nova.id;
  }

  let id;
  try {
    id = await repo.criar({
      cliente_id: clienteId,
      inicio,
      fim,
      observacoes: dados.observacoes,
      servicos,
    });
  } catch (erro) {
    // Se o horário foi ocupado nesse meio tempo, desfaz o cadastro rápido.
    if (criouCliente) await clientesRepo.remover(clienteId).catch(() => {});
    throw traduzirConflito(erro);
  }

  await lembretes.agendarSeguro(id);
  return repo.buscarPorId(id);
}

export async function remarcar(id, dados, usuario) {
  const atual = await buscar(id);
  if (!EDITAVEIS.includes(atual.status)) {
    throw new AppError('Só é possível remarcar agendamentos agendados ou confirmados', 409);
  }

  const servicos = dados.servicos ? await validarServicos(dados.servicos) : null;
  const minutos = servicos
    ? servicos.reduce((soma, s) => soma + s.duracao_min, 0)
    : atual.servicos.reduce((soma, s) => soma + s.duracao_min, 0);

  const { inicio, fim, fuso } = await repo.calcularPeriodo(dados.data, dados.hora, minutos);
  await checarBloqueios(inicio, fim, fuso, dados.forcar_bloqueio, usuario);

  try {
    await repo.remarcar({ id, inicio, fim, observacoes: dados.observacoes, servicos });
  } catch (erro) {
    throw traduzirConflito(erro);
  }
  await lembretes.agendarSeguro(id);
  return buscar(id);
}

export async function mudarStatus(id, { status, valor_cobrado }) {
  const atual = await buscar(id);
  if (!TRANSICOES[atual.status].includes(status)) {
    throw new AppError(`Não é possível mudar de "${atual.status}" para "${status}"`, 409);
  }
  if (valor_cobrado !== undefined && status !== 'concluido') {
    throw new AppError('valor_cobrado só pode ser informado ao concluir', 400);
  }
  if ((status === 'concluido' || status === 'faltou') && new Date(atual.inicio) > new Date()) {
    throw new AppError('O atendimento ainda não começou', 409);
  }
  const valor = status === 'concluido' ? (valor_cobrado ?? atual.valor_previsto) : null;
  await repo.mudarStatus(id, status, valor);

  if (status === 'agendado') await lembretes.agendarSeguro(id);
  else await lembretes.cancelarSeguro(id, `status_${status}`);

  return buscar(id);
}

export async function vincularRetorno(id, retornoId) {
  const atual = await buscar(id);
  if (!EDITAVEIS.includes(atual.status)) {
    throw new AppError('O agendamento precisa estar agendado ou confirmado', 409);
  }
  if (await repo.retornoVinculado(id)) {
    throw new AppError('Este agendamento já tem um retorno vinculado', 409);
  }
  const retorno = await repo.buscarRetorno(retornoId);
  if (!retorno) throw new AppError('Retorno não encontrado', 404);
  if (retorno.cliente_id !== atual.cliente_id) {
    throw new AppError('O retorno pertence a outra cliente', 400);
  }
  if (retorno.status !== 'pendente') {
    throw new AppError('Só retornos pendentes podem ser vinculados', 409);
  }
  if (!(await repo.vincularRetorno(id, retornoId))) {
    throw new AppError('O retorno já foi vinculado por outra operação', 409);
  }
  return buscar(id);
}

export async function desvincularRetorno(id) {
  await buscar(id);
  if (!(await repo.desvincularRetorno(id))) {
    throw new AppError('Este agendamento não tem retorno vinculado', 404);
  }
  return buscar(id);
}

export async function sobBloqueio(bloqueioId) {
  if (!(await repo.bloqueioExiste(bloqueioId))) throw new AppError('Bloqueio não encontrado', 404);
  return repo.agendamentosSobBloqueio(bloqueioId);
}