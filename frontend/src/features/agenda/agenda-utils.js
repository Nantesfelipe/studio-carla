export const PX_HORA = 56;
const HORA_INICIAL = 8;
const HORA_FINAL = 19;

export const minutosDe = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

// Fim em minutos; se o horário "virou" a meia-noite, limita em 24:00.
const fimEmMinutos = (inicio, fim) => {
  const f = minutosDe(fim);
  return f <= minutosDe(inicio) ? 1440 : f;
};

// Faixa de horas exibida: 08–19 por padrão, ampliada se houver algo fora disso.
export function faixaDeHoras(agendamentos, bloqueios) {
  let ini = HORA_INICIAL;
  let fim = HORA_FINAL;
  const itens = [
    ...agendamentos.map((a) => [a.hora_inicio, a.hora_fim]),
    ...bloqueios.filter((b) => !b.dia_inteiro && b.hora_inicio).map((b) => [b.hora_inicio, b.hora_fim]),
  ];
  for (const [i, f] of itens) {
    ini = Math.min(ini, Math.floor(minutosDe(i) / 60));
    fim = Math.max(fim, Math.ceil(fimEmMinutos(i, f) / 60));
  }
  return { ini, fim: Math.min(fim, 24) };
}

export function posicao(horaInicio, horaFim, faixa) {
  const top = ((minutosDe(horaInicio) - faixa.ini * 60) * PX_HORA) / 60;
  const altura = ((fimEmMinutos(horaInicio, horaFim) - minutosDe(horaInicio)) * PX_HORA) / 60;
  return { top, altura: Math.max(altura, 26) };
}

export const textoDosServicos = (servicos) => servicos.map((s) => s.nome).join(' + ');
