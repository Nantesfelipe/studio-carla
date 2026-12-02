import { z } from 'zod';
import { ehDataIso } from '../utils/datas.js';

export const retornoBody = z.object({
  data_retorno: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD')
    .refine(ehDataIso, 'Data inválida'),
  observacao: z.string().trim().max(300).nullish().transform((v) => v || null),
}).strict();

export const statusRetornoBody = z.object({
  status: z.enum(['pendente', 'realizado', 'cancelado']),
}).strict();