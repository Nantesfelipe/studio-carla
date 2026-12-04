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

const doisDigitos = (n) => String(n).padStart(2, '0');

// Toque num ponto da coluna do dia -> 'HH:MM' arredondado para baixo, de 30 em 30 min.
export function horaDoToque(y, faixa) {
  const meias = Math.max(0, Math.floor((y / PX_HORA) * 2));
  const minutos = Math.min(faixa.ini * 60 + meias * 30, 23 * 60 + 30);
  return `${doisDigitos(Math.floor(minutos / 60))}:${doisDigitos(minutos % 60)}`;
}

// '10:00' + 90 -> '11:30' (null se passar da meia-noite)
export function somarMinutos(hhmm, minutos) {
  const total = minutosDe(hhmm) + minutos;
  if (total >= 1440) return null;
  return `${doisDigitos(Math.floor(total / 60))}:${doisDigitos(total % 60)}`;
}

// Soma preços em string ('50.00') sem usar decimal de ponto flutuante.
export function somarPrecos(precos) {
  const centavos = precos.reduce((soma, preco) => {
    const [inteiro, cents = '00'] = String(preco).split('.');
    return soma + Number(inteiro) * 100 + Number(cents.padEnd(2, '0').slice(0, 2));
  }, 0);
  return `${Math.floor(centavos / 100)}.${doisDigitos(centavos % 100)}`;
}

// O servidor recusa horário bloqueado; a admin pode insistir.
export const ehErroDeBloqueio = (erro) =>
  erro?.status === 409 && String(erro.message).startsWith('Horário bloqueado');

export const textoDoBloqueio = (erro) => String(erro.message).split('. A administradora')[0];