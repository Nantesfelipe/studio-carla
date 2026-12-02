import { z } from 'zod';

export const horarioLembreteBody = z.object({
  data: z.iso.date(),
  hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use o formato HH:MM'),
  mensagem: z.string().trim().max(1000).optional(),
}).strict();

export const mensagemLembreteBody = z.object({
  mensagem: z.string().trim().max(1000).nullable(),
}).strict();

export const ativoLembreteBody = z.object({
  ativo: z.boolean(),
}).strict();

export const listaLembretesQuery = z.object({
  de: z.iso.date().optional(),
  ate: z.iso.date().optional(),
  status: z.enum([
    'pendente', 'processando', 'enviado', 'entregue', 'lido',
    'falhou', 'cancelado', 'ignorado', 'todos',
  ]).optional(),
}).strict();