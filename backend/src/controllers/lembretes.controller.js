import * as service from '../services/lembretes.service.js';
import { listaLembretesQuery } from '../validators/lembrete.validator.js';
import { AppError } from '../utils/AppError.js';

export async function obter(req, res) {
  res.json(await service.obter(req.params.id));
}

export async function alterarHorario(req, res) {
  res.json(await service.alterarHorario(req.params.id, req.body));
}

export async function alterarMensagem(req, res) {
  res.json(await service.alterarMensagem(req.params.id, req.body.mensagem));
}

export async function definirAtivo(req, res) {
  res.json(await service.definirAtivo(req.params.id, req.body.ativo));
}

export async function listar(req, res) {
  const r = listaLembretesQuery.safeParse(req.query);
  if (!r.success) {
    const msg = r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new AppError(msg, 400);
  }
  res.json(await service.listar(r.data));
}