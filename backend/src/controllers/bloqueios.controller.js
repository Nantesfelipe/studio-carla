import * as service from '../services/bloqueios.service.js';
import { lerDataQuery } from '../utils/datas.js';

export async function listar(req, res) {
  const de = lerDataQuery(req.query.de, 'de');
  const ate = lerDataQuery(req.query.ate, 'ate');
  res.json(await service.listarPorPeriodo({ de, ate }));
}

export async function obter(req, res) {
  res.json(await service.obter(req.params.id));
}

export async function criar(req, res) {
  res.status(201).json(await service.criar(req.body));
}

export async function atualizar(req, res) {
  res.json(await service.atualizar(req.params.id, req.body));
}

export async function remover(req, res) {
  await service.remover(req.params.id);
  res.status(204).end();
}