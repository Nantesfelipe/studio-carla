import * as service from '../services/configuracoes.service.js';

export async function obter(req, res) {
  res.json(await service.obter());
}

export async function atualizar(req, res) {
  res.json(await service.atualizar(req.body));
}   