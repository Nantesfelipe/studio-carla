import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import routes from './routes/index.js';
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros.js';

const app = express();

app.use(helmet());
app.use(express.json());
app.use(cookieParser());

app.use('/api', routes);

app.use(rotaNaoEncontrada);
app.use(tratarErros);

export default app;