import * as repo from '../repositories/configuracoes.repository.js';
import * as lembretes from './lembretes.service.js';
import { AppError } from '../utils/AppError.js';
import { MODELO_PADRAO, MARCADORES, exigirMarcadoresValidos } from '../utils/lembrete.js';

export async function obter() {
  const config = await repo.buscar();
  return { ...config, mensagem_padrao: MODELO_PADRAO, marcadores: MARCADORES };
}

export async function atualizar(dados) {
  if (dados.lembrete_mensagem_modelo) exigirMarcadoresValidos(dados.lembrete_mensagem_modelo);

  const atual = await repo.buscar();
  const final = { ...atual, ...dados };

  if (final.lembrete_janela_inicio >= final.lembrete_janela_fim) {
    throw new AppError('O início da janela deve ser anterior ao fim', 400);
  }
  if (final.lembrete_antecedencia_minima_minutos > final.lembrete_antecedencia_curta_minutos) {
    throw new AppError('A antecedência mínima não pode ser maior que a de última hora', 400);
  }

  await repo.atualizar(dados);

  const mudouRegra = Object.keys(dados).some(
    (k) =>
      k === 'fuso_horario' ||
      (k.startsWith('lembrete_') && k !== 'lembrete_padrao_revisado' && k !== 'lembrete_mensagem_modelo')
  );
  if (mudouRegra) await lembretes.recalcularTodos();

  return obter();
}