import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import routes from './routes/index.js';
import { env } from './config/env.js';
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros.js';

const app = express();

// FRONTEND_URL pode ter várias origens separadas por vírgula.
const origensPermitidas = env.frontendUrl.split(',').map((o) => o.trim()).filter(Boolean);

app.use(helmet());
app.use(cors({ origin: origensPermitidas, credentials: true, maxAge: 600 }));
app.use(express.json());
app.use(cookieParser());

app.use('/api', routes);

app.use(rotaNaoEncontrada);
app.use(tratarErros);

export default app;
