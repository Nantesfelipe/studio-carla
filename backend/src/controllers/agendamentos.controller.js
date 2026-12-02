import * as service from '../services/agendamentos.service.js';
import { listaQuery } from '../validators/agendamento.validator.js';
import { AppError } from '../utils/AppError.js';

export async function criar(req, res) {
  res.status(201).json(await service.criar(req.body, req.usuario));
}

export async function buscar(req, res) {
  res.json(await service.buscar(req.params.id));
}

export async function listar(req, res) {
  const r = listaQuery.safeParse(req.query);
  if (!r.success) {
    const msg = r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
   throw new AppError(msg, 400);
  }
  res.json(await service.listar(r.data));
}

export async function remarcar(req, res) {
  res.json(await service.remarcar(req.params.id, req.body, req.usuario));
}

export async function mudarStatus(req, res) {
  res.json(await service.mudarStatus(req.params.id, req.body));
}

export async function vincularRetorno(req, res) {
  res.json(await service.vincularRetorno(req.params.id, req.body.retorno_id));
}

export async function desvincularRetorno(req, res) {
  res.json(await service.desvincularRetorno(req.params.id));
}

export async function sobBloqueio(req, res) {
  res.json(await service.sobBloqueio(req.params.id));
}