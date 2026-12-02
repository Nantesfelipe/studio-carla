import { z } from 'zod';

export const categoriaBody = z.object({
  nome: z.string().trim().min(1).max(80),
  ordem: z.number().int().min(0).default(0),
}).strict();

export const ativaBody = z.object({
  ativa: z.boolean(),
}).strict();