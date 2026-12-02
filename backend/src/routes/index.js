import { Router } from 'express';
import { saude } from '../controllers/health.controller.js';
import { autenticar } from '../middlewares/auth.js';
import authRoutes from './auth.routes.js';
import bloqueiosRoutes from './bloqueios.routes.js';
import categoriasRoutes from './categorias.routes.js';
import clientesRoutes from './clientes.routes.js';
import retornosRoutes from './retornos.routes.js';
import servicosRoutes from './servicos.routes.js';
import configuracoesRoutes from './configuracoes.routes.js';
import agendamentosRoutes from './agendamentos.routes.js';
import lembretesRoutes from './lembretes.routes.js';
import whatsappRoutes from './whatsapp.routes.js';
import resumoRoutes from './resumo.routes.js';

const router = Router();

router.get('/saude', saude);
router.use('/auth', authRoutes);
router.use('/bloqueios', autenticar, bloqueiosRoutes);
router.use('/categorias', autenticar, categoriasRoutes);
router.use('/clientes', autenticar, clientesRoutes);
router.use('/retornos', autenticar, retornosRoutes);
router.use('/servicos', autenticar, servicosRoutes);
router.use('/configuracoes', autenticar, configuracoesRoutes);
router.use('/agendamentos', autenticar, agendamentosRoutes);
router.use('/lembretes', autenticar, lembretesRoutes);
router.use('/whatsapp', autenticar, whatsappRoutes);
router.use('/resumo', autenticar, resumoRoutes);

export default router;