import pg from 'pg';
import { env } from './env.js';

// BIGINT volta como texto por padrão; nossos ids são pequenos, viram número
pg.types.setTypeParser(20, (valor) => Number(valor));

export const pool = new pg.Pool({ connectionString: env.databaseUrl });

export const query = (texto, parametros) => pool.query(texto, parametros);