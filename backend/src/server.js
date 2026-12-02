import app from './app.js';
import { env } from './config/env.js';
import { iniciarWhatsapp } from './integrations/whatsapp.js';
import { iniciarAgendador } from './jobs/lembretes.job.js';


app.listen(env.port, () => {
  console.log(`API rodando na porta ${env.port}`);   
  iniciarWhatsapp();
  iniciarAgendador();
});