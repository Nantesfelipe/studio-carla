const MS_DIA = 86_400_000;

// 'AAAA-MM-DD' -> Date em UTC (sem deslocamento de fuso)
function emUtc(data) {
  const [a, m, d] = data.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

export function dataPorExtenso(data) {
  return maiuscula(
    emUtc(data).toLocaleDateString('pt-BR', {
      timeZone: 'UTC',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    })
  );
}

// 'qua, 02/12'
export function diaCurto(data) {
  const dia = emUtc(data).toLocaleDateString('pt-BR', { timeZone: 'UTC', weekday: 'short' });
  return `${dia.replace('.', '')}, ${dataCurta(data)}`;
}

// '03/12'
export function dataCurta(data) {
  const [, m, d] = data.split('-');
  return `${d}/${m}`;
}

// diferença em dias entre duas datas 'AAAA-MM-DD'
export function diasEntre(de, ate) {
  return Math.round((emUtc(ate) - emUtc(de)) / MS_DIA);
}

// '245.00' -> 'R$ 245' ; '245.50' -> 'R$ 245,50'
export function moeda(valor) {
  const [inteiro, centavos = '00'] = String(valor ?? '0').split('.');
  const milhar = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const cents = centavos.padEnd(2, '0').slice(0, 2);
  return cents === '00' ? `R$ ${milhar}` : `R$ ${milhar},${cents}`;
}

// instante (ISO UTC) -> 'HH:MM' no fuso do estúdio
export function horaDoEstudio(iso) {
  return new Date(iso).toLocaleTimeString('pt-BR', {
    timeZone: 'America/Campo_Grande',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// '5567977772222' -> '(67) 97777-2222'
export function telefoneBonito(telefone) {
  const digitos = String(telefone ?? '').replace(/\D/g, '');
  const local = digitos.startsWith('55') && digitos.length >= 12 ? digitos.slice(2) : digitos;
  if (local.length === 11) return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
  if (local.length === 10) return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  return telefone ?? '';
}

// 'Ana Lima' -> 'AL'
export function iniciais(nome) {
  const partes = String(nome ?? '').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  const primeira = partes[0][0];
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (primeira + ultima).toUpperCase();
}

// ---------- Agenda ----------
const FUSO_ESTUDIO = 'America/Campo_Grande';
const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export function ehDataValida(data) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data ?? '')) return false;
  const d = emUtc(data);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(data);
}

// 'AAAA-MM-DD' de hoje no fuso do estúdio (não do computador de quem usa)
export function hojeNoEstudio() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO_ESTUDIO }).format(new Date());
}

// 'AAAA-MM-DDTHH:MM' do momento atual no fuso do estúdio
export function agoraNoEstudio() {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: FUSO_ESTUDIO,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value])
  );
  return `${partes.year}-${partes.month}-${partes.day}T${partes.hour}:${partes.minute}`;
}

export function somarDias(data, dias) {
  const d = emUtc(data);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

// segunda-feira da semana da data informada
export function inicioDaSemana(data) {
  const diaDaSemana = (emUtc(data).getUTCDay() + 6) % 7;
  return somarDias(data, -diaDaSemana);
}

// 'Dezembro 2026'
export function mesEAno(data) {
  const mes = emUtc(data).toLocaleDateString('pt-BR', { timeZone: 'UTC', month: 'long' });
  return `${maiuscula(mes)} ${data.slice(0, 4)}`;
}

// 'Seg'
export function diaSemanaAbreviado(data) {
  const dia = emUtc(data).toLocaleDateString('pt-BR', { timeZone: 'UTC', weekday: 'short' });
  return maiuscula(dia.replace('.', ''));
}

// '2' (sem zero à esquerda)
export const diaDoMes = (data) => String(Number(data.slice(8, 10)));

// '30 nov – 5 dez'
export function periodoCurto(de, ate) {
  const f = (d) => `${Number(d.slice(8, 10))} ${MESES_CURTOS[Number(d.slice(5, 7)) - 1]}`;
  return `${f(de)} – ${f(ate)}`;
}
