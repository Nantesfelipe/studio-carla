import { z } from 'zod';

export { idParams } from './comum.validator.js';

export const servicoBody = z.object({
  categoria_id: z.number().int().positive(),
  nome: z.string().trim().min(1).max(120),
  descricao: z.string().trim().max(300).nullish().transform((v) => v || null),
  preco: z.number().min(0).max(99999.99).nullish().transform((v) => v ?? null),
  duracao_min: z.number().int().min(1).max(1440).nullish().transform((v) => v ?? null),
  eh_adicional: z.boolean().default(false),
  ordem: z.number().int().min(0).default(0),
}).strict();

export const ativoBody = z.object({
  ativo: z.boolean(),
}).strict();