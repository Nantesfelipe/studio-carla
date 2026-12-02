import * as service from '../services/resumo.service.js';

export async function obter(req, res) {
  res.json(await service.obter(req.usuario?.papel));
}