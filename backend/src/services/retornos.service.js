import * as repo from '../repositories/retornos.repository.js';
import * as clientesRepo from '../repositories/clientes.repository.js';
import { AppError } from '../utils/AppError.js';
import { somarDias } from '../utils/datas.js';

async function exigirCliente(id) {
  const cliente = await clientesRepo.buscarPorId(id);
  if (!cliente) throw new AppError('Cliente não encontrada', 404);
  return cliente;
}

async function exigirRetorno(id) {
  const retorno = await repo.buscarPorId(id);
  if (!retorno) throw new AppError('Retorno não encontrado', 404);
  return retorno;
}

async function garantirNaoPassado(data) {
  const hoje = await repo.hojeNoFuso();
  if (data < hoje) throw new AppError('A data do retorno não pode estar no passado', 400);
}

export async function listarDaCliente(clienteId) {
  await exigirCliente(clienteId);
  return repo.listarPorCliente(clienteId);
}

export async function criar(clienteId, dados) {
  const cliente = await exigirCliente(clienteId);
  if (cliente.status === 'inativa') {
    throw new AppError('Cliente inativa: reative-a antes de registrar um retorno', 409);
  }
  await garantirNaoPassado(dados.data_retorno);
  // Quando existirem os bloqueios, aqui avisamos se a data cai em viagem ou folga
  return repo.criar(clienteId, dados);
}

export async function listarPorPeriodo({ status, de, ate }) {
  const hoje = await repo.hojeNoFuso();
  const inicio = de ?? hoje;
  const fim = ate ?? somarDias(inicio, 7);

  if (inicio > fim) throw new AppError('A data inicial não pode ser depois da final', 400);
  if (somarDias(inicio, 366) < fim) throw new AppError('O período máximo é de 366 dias', 400);

  return repo.listarPorPeriodo({ status, de: inicio, ate: fim });
}

export async function atualizar(id, dados) {
  const retorno = await exigirRetorno(id);
  if (retorno.status !== 'pendente') {
    throw new AppError('Só retornos pendentes podem ser editados', 409);
  }
  await garantirNaoPassado(dados.data_retorno);
  return repo.atualizar(id, dados);
}

export async function definirStatus(id, status) {
  const retorno = await exigirRetorno(id);
  if (retorno.status === 'agendado') {
    throw new AppError('Retorno vinculado a um agendamento: altere pela agenda', 409);
  }
  return repo.atualizarStatus(id, status);
}