import { z } from 'zod';

export const loginBody = z.object({
  email: z.string().trim().email().max(200),
  senha: z.string().min(1).max(200),
}).strict();


export const senhaBody = z.object({
  senha_atual: z.string().min(1, 'Informe a senha atual'),
  nova_senha: z.string().min(8, 'Mínimo de 8 caracteres').max(72, 'Máximo de 72 caracteres'),
}).strict();