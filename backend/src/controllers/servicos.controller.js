import * as service from '../services/servicos.service.js';

export async function listar(req, res) {
  const incluirInativos = req.query.incluirInativos === 'true';
  res.json(await service.listar({ incluirInativos }));
}

export async function obter(req, res) {
  res.json(await service.obter(req.params.id));
}

export async function criar(req, res) {
  const servico = await service.criar(req.body);
  res.status(201).json(servico);
}

export async function atualizar(req, res) {
  res.json(await service.atualizar(req.params.id, req.body));
}

export async function definirAtivo(req, res) {
  res.json(await service.definirAtivo(req.params.id, req.body.ativo));
}