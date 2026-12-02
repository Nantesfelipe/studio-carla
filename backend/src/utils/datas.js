import { AppError } from './AppError.js';

export function ehDataIso(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const data = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().startsWith(valor);
}

export function somarDias(valorIso, dias) {
  const data = new Date(`${valorIso}T00:00:00Z`);
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

const ehBissexto = (ano) => (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;

export function deslocarAnos(valorIso, anos) {
  const [ano, mes, dia] = valorIso.split('-').map(Number);
  const novoAno = ano + anos;
  const novoDia = mes === 2 && dia === 29 && !ehBissexto(novoAno) ? 28 : dia;
  return [
    String(novoAno).padStart(4, '0'),
    String(mes).padStart(2, '0'),
    String(novoDia).padStart(2, '0'),
  ].join('-');
}

export function lerDataQuery(valor, nome) {
  if (valor === undefined) return null;
  if (!ehDataIso(valor)) {
    throw new AppError(`Parâmetro "${nome}" inválido (use AAAA-MM-DD)`, 400);
  }
  return valor;
}