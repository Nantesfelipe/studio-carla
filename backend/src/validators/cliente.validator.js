import { z } from 'zod';

const normalizarTelefone = (valor) => {
  let digitos = valor.replace(/\D/g, '');
  if (digitos.length === 10 || digitos.length === 11) {
    digitos = `55${digitos}`;
  }
  return digitos;
};

// Opcional: a cliente pode ser cadastrada só com o nome (cadastro rápido).
// Texto vazio, null ou ausente viram null; se vier preenchido, precisa ser um celular válido.
export const telefone = z
  .string()
  .trim()
  .transform((valor) => (valor === '' ? null : normalizarTelefone(valor)))
  .refine((d) => d === null || /^55\d{2}9\d{8}$/.test(d), 'Informe um celular com DDD (ex.: 67 99111-2222)')
  .nullish()
  .transform((valor) => valor ?? null);

const dataValida = (valor) => {
  const data = new Date(`${valor}T00:00:00Z`);
  const hoje = new Date().toISOString().slice(0, 10);
  return (
    !Number.isNaN(data.getTime()) &&
    data.toISOString().startsWith(valor) &&
    valor >= '1900-01-01' &&
    valor <= hoje
  );
};

const dataNascimento = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD')
  .refine(dataValida, 'Data de nascimento inválida');

export const clienteBody = z.object({
  nome: z.string().trim().min(2).max(120),
  telefone,
  data_nascimento: dataNascimento.nullish().transform((v) => v ?? null),
  alergias_obs: z.string().trim().max(500).nullish().transform((v) => v || null),
  observacoes: z.string().trim().max(1000).nullish().transform((v) => v || null),
  // Sem o campo = não mexe (na criação vale "sim"). Só muda quando enviado.
  consentimento_whatsapp: z.boolean().optional(),
}).strict();

export const statusBody = z.object({
  status: z.enum(['ativa', 'inativa']),
}).strict();