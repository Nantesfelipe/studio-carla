import { z } from 'zod';

const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use o formato HH:MM');

const fuso = z.string().refine((v) => {
  try { new Intl.DateTimeFormat('pt-BR', { timeZone: v }); return true; }
  catch { return false; }
}, 'Fuso horário inválido');

export const configuracaoBody = z.object({
  fuso_horario: fuso.optional(),
  lembrete_ativo: z.boolean().optional(),
  lembrete_antecedencia_horas: z.number().int().min(1).max(168).optional(),
  lembrete_antecedencia_curta_minutos: z.number().int().min(5).max(720).optional(),
  lembrete_antecedencia_minima_minutos: z.number().int().min(0).max(720).optional(),
  lembrete_janela_inicio: hora.optional(),
  lembrete_janela_fim: hora.optional(),
  lembrete_padrao_revisado: z.boolean().optional(),
  lembrete_mensagem_modelo: z.string().trim().min(10).max(1000).optional(),
}).strict()
  .refine((o) => Object.keys(o).length > 0, 'Envie ao menos um campo');