import { z } from 'zod';

export { idParams } from './comum.validator.js';

export const agendamentoBody = z.object({
  cliente_id: z.number().int().positive(),
  data: z.iso.date(),
  hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use o formato HH:MM'),
  servicos: z.array(z.number().int().positive()).min(1).max(10)
    .refine((ids) => new Set(ids).size === ids.length, 'Serviços repetidos'),
  observacoes: z.string().trim().max(500).optional(),
  forcar_bloqueio: z.boolean().optional(),
}).strict();

export const listaQuery = z.object({
  de: z.iso.date().optional(),
  ate: z.iso.date().optional(),
  status: z.enum(['agendado', 'confirmado', 'concluido', 'cancelado', 'faltou', 'todos']).optional(),
  cliente_id: z.coerce.number().int().positive().optional(),
}).strict();

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export const remarcarBody = z.object({
  data: z.iso.date(),
  hora: z.string().regex(HORA, 'Use o formato HH:MM'),
  servicos: z.array(z.number().int().positive()).min(1).max(10)
    .refine((ids) => new Set(ids).size === ids.length, 'Serviços repetidos')
    .optional(),
  observacoes: z.string().trim().max(500).optional(),
  forcar_bloqueio: z.boolean().optional(),
}).strict();

export const statusAgendamentoBody = z.object({
  status: z.enum(['agendado', 'confirmado', 'concluido', 'cancelado', 'faltou']),
  valor_cobrado: z.number().min(0).max(99999999.99).optional(),
}).strict();

export const retornoVinculoBody = z.object({
  retorno_id: z.number().int().positive(),
}).strict();