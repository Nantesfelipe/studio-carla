import pg from 'pg';
import { env } from './env.js';

// BIGINT (tipo 20) volta como texto por padrão; nossos ids são pequenos, viram número
pg.types.setTypeParser(20, (valor) => Number(valor));

// DATE (tipo 1082) deixa de virar objeto Date e volta como texto 'AAAA-MM-DD'
pg.types.setTypeParser(1082, (valor) => valor);

export const pool = new pg.Pool({ connectionString: env.databaseUrl });

export const query = (texto, parametros) => pool.query(texto, parametros);