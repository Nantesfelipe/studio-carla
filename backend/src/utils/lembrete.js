import { AppError } from './AppError.js';

export const MODELO_PADRAO =
  '{{saudacao}}, {{nome}}! Passando para lembrar do seu horário agendado para {{dia}}, ' +
  'às {{hora}} ({{servico}}). Você confirma? Responda SIM para confirmar ou me avise ' +
  'se precisar remarcar.';

export const MARCADORES = ['saudacao', 'nome', 'dia', 'hora', 'servico'];

const DIAS = [
  'domingo', 'segunda-feira', 'terça-feira', 'quarta-feira',
  'quinta-feira', 'sexta-feira', 'sábado',
];

export function saudacao(hora) {
  if (hora < 12) return 'Bom dia';
  if (hora < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function montarValores({ clienteNome, data, horaInicio, servicosTexto, horaEnvio }) {
  const [, mes, dia] = data.split('-');
  const semana = DIAS[new Date(`${data}T12:00:00Z`).getUTCDay()];
  return {
    saudacao: saudacao(horaEnvio),
    nome: clienteNome.trim().split(/\s+/)[0],
    dia: `${semana}, ${dia}/${mes}`,
    hora: horaInicio,
    servico: (servicosTexto ?? '').slice(0, 100),
  };
}

export function renderizar(texto, valores) {
  return texto.replace(/\{\{(\w+)\}\}/g, (inteiro, chave) => valores[chave] ?? inteiro);
}

export function exigirMarcadoresValidos(texto) {
  const usados = [...texto.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]);
  const invalidos = [...new Set(usados.filter((m) => !MARCADORES.includes(m)))];
  if (invalidos.length) {
    const lista = MARCADORES.map((m) => `{{${m}}}`).join(', ');
    throw new AppError(
      `Marcadores inválidos: ${invalidos.map((m) => `{{${m}}}`).join(', ')}. Use: ${lista}`,
      400
    );
  }
}