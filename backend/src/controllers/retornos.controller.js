import * as service from '../services/retornos.service.js';
import { AppError } from '../utils/AppError.js';
import { ehDataIso } from '../utils/datas.js';

const STATUS = ['pendente', 'agendado', 'realizado', 'cancelado'];

function lerData(valor, nome) {
  if (valor === undefined) return null;
  if (!ehDataIso(valor)) {
    throw new AppError(`Parâmetro "${nome}" inválido (use AAAA-MM-DD)`, 400);
  }
  return valor;
}

export async function listarPorPeriodo(req, res) {
  let status = 'pendente';
  if (req.query.status === 'todos') {
    status = null;
  } else if (req.query.status !== undefined) {
    if (!STATUS.includes(req.query.status)) {
      throw new AppError('Parâmetro "status" inválido', 400);
    }
    status = req.query.status;
  }

  const de = lerData(req.query.de, 'de');
  const ate = lerData(req.query.ate, 'ate');
  res.json(await service.listarPorPeriodo({ status, de, ate }));
}

export async function listarDaCliente(req, res) {
  res.json(await service.listarDaCliente(req.params.id));
}

export async function criarParaCliente(req, res) {
  res.status(201).json(await service.criar(req.params.id, req.body));
}

export async function atualizar(req, res) {
  res.json(await service.atualizar(req.params.id, req.body));
}

export async function definirStatus(req, res) {
  res.json(await service.definirStatus(req.params.id, req.body.status));
}