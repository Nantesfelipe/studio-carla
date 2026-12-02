import * as repo from '../repositories/bloqueios.repository.js';
import { hojeNoFuso } from '../repositories/configuracoes.repository.js';
import { AppError } from '../utils/AppError.js';
import { deslocarAnos, somarDias } from '../utils/datas.js';

// Monta os extremos do bloqueio: o fim de um dia inteiro é a meia-noite do dia seguinte
function montarPeriodo(dados) {
  const diaInteiro = dados.hora_inicio === null;
  const dataFim = dados.data_fim ?? dados.data_inicio;
  const comum = { motivo: dados.motivo, recorrente: dados.recorrente_anual, diaInteiro };

  if (diaInteiro) {
    return {
      ...comum,
      inicioData: dados.data_inicio,
      inicioHora: '00:00',
      fimData: somarDias(dataFim, 1),
      fimHora: '00:00',
    };
  }
  return {
    ...comum,
    inicioData: dados.data_inicio,
    inicioHora: dados.hora_inicio,
    fimData: dados.data_inicio,
    fimHora: dados.hora_fim,
  };
}

function resumo(b, dataInicio, dataFim) {
  return {
    id: b.id,
    motivo: b.motivo,
    dia_inteiro: b.dia_inteiro,
    recorrente_anual: b.recorrente_anual,
    data_inicio: dataInicio,
    data_fim: dataFim,
    hora_inicio: b.hora_inicio,
    hora_fim: b.hora_fim,
  };
}

// Transforma um bloqueio em suas ocorrências dentro do período [de, ate]
function expandir(b, de, ate) {
  if (!b.recorrente_anual) {
    const dentro = b.data_inicio <= ate && b.data_fim >= de;
    return dentro ? [resumo(b, b.data_inicio, b.data_fim)] : [];
  }

  const anoOriginal = Number(b.data_inicio.slice(0, 4));
  const anoInicial = Math.max(anoOriginal, Number(de.slice(0, 4)) - 1);
  const anoFinal = Number(ate.slice(0, 4));
  const ocorrencias = [];

  for (let ano = anoInicial; ano <= anoFinal; ano++) {
    const inicio = deslocarAnos(b.data_inicio, ano - anoOriginal);
    const fim = deslocarAnos(b.data_fim, ano - anoOriginal);
    if (inicio <= ate && fim >= de) ocorrencias.push(resumo(b, inicio, fim));
  }
  return ocorrencias;
}

export async function listarPorPeriodo({ de, ate }) {
  const hoje = await hojeNoFuso();
  const inicio = de ?? hoje;
  const fim = ate ?? somarDias(inicio, 90);

  if (inicio > fim) throw new AppError('A data inicial não pode ser depois da final', 400);
  if (somarDias(inicio, 366) < fim) throw new AppError('O período máximo é de 366 dias', 400);

  const candidatos = await repo.listarCandidatos({ de: inicio, ate: fim });
  return candidatos
    .flatMap((b) => expandir(b, inicio, fim))
    .sort((a, b) => a.data_inicio.localeCompare(b.data_inicio) || a.id - b.id);
}

export async function obter(id) {
  const bloqueio = await repo.buscarPorId(id);
  if (!bloqueio) throw new AppError('Bloqueio não encontrado', 404);
  return bloqueio;
}

export async function criar(dados) {
  // Quando a agenda existir, aqui avisamos dos agendamentos que caem neste período
  const id = await repo.criar(montarPeriodo(dados));
  return repo.buscarPorId(id);
}

export async function atualizar(id, dados) {
  const atualizado = await repo.atualizar(id, montarPeriodo(dados));
  if (!atualizado) throw new AppError('Bloqueio não encontrado', 404);
  return repo.buscarPorId(id);
}

export async function remover(id) {
  const removido = await repo.remover(id);
  if (!removido) throw new AppError('Bloqueio não encontrado', 404);
}