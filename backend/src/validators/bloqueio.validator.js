import { z } from 'zod';
import { ehDataIso, somarDias } from '../utils/datas.js';

const data = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD')
  .refine(ehDataIso, 'Data inválida');

const hora = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use o formato HH:MM');

export const bloqueioBody = z
  .object({
    data_inicio: data,
    data_fim: data.nullish().transform((v) => v ?? null),
    hora_inicio: hora.nullish().transform((v) => v ?? null),
    hora_fim: hora.nullish().transform((v) => v ?? null),
    motivo: z.string().trim().min(1).max(120),
    recorrente_anual: z.boolean().default(false),
  })
  .strict()
  .superRefine((d, ctx) => {
    // Impede validações com datas inválidas
    if (!ehDataIso(d.data_inicio)) return;

    if (d.data_fim !== null && !ehDataIso(d.data_fim)) return;

    const erro = (campo, message) => {
      ctx.addIssue({
        code: 'custom',
        path: [campo],
        message,
      });
    };

    const dataFim = d.data_fim ?? d.data_inicio;
    const temHora = d.hora_inicio !== null || d.hora_fim !== null;

    // Verifica se a data final é anterior à inicial
    if (dataFim < d.data_inicio) {
      erro('data_fim', 'A data final não pode ser antes da inicial');
    }

    // Verifica duração máxima de 366 dias
    if (somarDias(d.data_inicio, 365) < dataFim) {
      erro('data_fim', 'O bloqueio pode durar no máximo 366 dias');
    }

    if (temHora) {
      if (d.hora_inicio === null || d.hora_fim === null) {
        erro('hora_fim', 'Informe hora_inicio e hora_fim juntas');
      } else if (d.hora_fim <= d.hora_inicio) {
        erro('hora_fim', 'A hora final deve ser depois da inicial');
      }

      if (dataFim !== d.data_inicio) {
        erro('data_fim', 'Bloqueio por horário vale para um único dia');
      }

      if (d.recorrente_anual) {
        erro(
          'recorrente_anual',
          'Só bloqueios de dia inteiro podem se repetir todo ano'
        );
      }
    } else if (
      d.recorrente_anual &&
      somarDias(d.data_inicio, 30) < dataFim
    ) {
      erro('data_fim', 'Bloqueios anuais podem durar no máximo 31 dias');
    }
  });