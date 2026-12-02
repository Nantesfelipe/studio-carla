import * as service from '../services/clientes.service.js';

const STATUS = ['ativa', 'inativa', 'pendente'];

// Se no seu auth.js o usuário não fica em req.usuario, troque só aqui.
const papelDe = (req) => req.usuario?.papel;

export async function listar(req, res) {
  const pagina = Math.max(1, parseInt(req.query.pagina, 10) || 1);
  const limite = Math.min(100, Math.max(1, parseInt(req.query.limite, 10) || 20));
  const busca = String(req.query.busca ?? '').trim().slice(0, 100);
  const status = STATUS.includes(req.query.status) ? req.query.status : null;

  res.json(await service.listar({ status, busca, pagina, limite }, papelDe(req)));
}

export async function obter(req, res) {
  res.json(await service.obter(req.params.id, papelDe(req)));
}

export async function criar(req, res) {
  res.status(201).json(await service.criar(req.body, papelDe(req)));
}

export async function atualizar(req, res) {
  res.json(await service.atualizar(req.params.id, req.body, papelDe(req)));
}

export async function definirStatus(req, res) {
  res.json(await service.definirStatus(req.params.id, req.body.status, papelDe(req)));
}