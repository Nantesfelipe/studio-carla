const obrigatoria = (nome) => {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Variável de ambiente ${nome} não definida`);
  return valor;
};

export const env = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: obrigatoria('JWT_SECRET'),
  // origem(ns) do front liberadas no CORS; várias separadas por vírgula
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  whatsapp: {
    // só envia de verdade com WHATSAPP_MODO=real; qualquer outro valor é simulação
    modo: process.env.WHATSAPP_MODO === 'real' ? 'real' : 'simulacao',
    authDir: process.env.WHATSAPP_AUTH_DIR || './whatsapp-auth',
  },
};

export default env;