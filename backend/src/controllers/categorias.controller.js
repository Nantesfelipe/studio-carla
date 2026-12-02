import * as service from '../services/categorias.service.js';

export async function listar(req, res) {
  const incluirInativas = req.query.incluirInativas === 'true';
  res.json(await service.listar({ incluirInativas }));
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

export async function definirAtiva(req, res) {
  res.json(await service.definirAtiva(req.params.id, req.body.ativa));
}