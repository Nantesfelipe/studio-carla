import fs from 'node:fs/promises';
import pino from 'pino';
import QRCode from 'qrcode';
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  Browsers,
} from '@whiskeysockets/baileys';
import { env } from '../config/env.js';

export class ErroWhatsapp extends Error {
  constructor(mensagem, { temporario = false, codigo = null } = {}) {
    super(mensagem);
    this.temporario = temporario;
    this.codigo = codigo;
  }
}

const logger = pino({ level: 'silent' });
let sock = null;
let estado = 'desconectado'; // desconectado | aguardando_qr | conectado
let qrAtual = null;
let tentativas = 0;
let reconectando = false;

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const aleatorio = (min, max) => Math.floor(min + Math.random() * (max - min));
const limparSessao = () => fs.rm(env.whatsapp.authDir, { recursive: true, force: true });

async function conectar() {
  const { state, saveCreds } = await useMultiFileAuthState(env.whatsapp.authDir);
  const { version } = await fetchLatestBaileysVersion().catch(() => ({}));

  const socket = makeWASocket({
    version,
    auth: state,
    logger,
    browser: Browsers.ubuntu('Chrome'),
    markOnlineOnConnect: false, // não "rouba" as notificações do celular da Carla
    syncFullHistory: false,
    getMessage: async () => undefined,
  });
  sock = socket;

  socket.ev.on('creds.update', saveCreds);
  socket.ev.on('connection.update', (update) => tratarConexao(socket, update));
}

function tratarConexao(socket, { connection, lastDisconnect, qr }) {
  if (socket !== sock) return;

  if (qr) {
    qrAtual = qr;
    estado = 'aguardando_qr';
  }
  if (connection === 'open') {
    estado = 'conectado';
    qrAtual = null;
    tentativas = 0;
    console.log('[WhatsApp] conectado');
  }
  if (connection === 'close') {
    estado = 'desconectado';
    qrAtual = null;
    const codigo = lastDisconnect?.error?.output?.statusCode;
    if (codigo === DisconnectReason.loggedOut) {
      console.warn('[WhatsApp] sessão encerrada pelo celular. Será preciso ler um novo QR.');
      limparSessao().then(() => agendarReconexao(1000));
    } else {
      agendarReconexao();
    }
  }
}

function agendarReconexao(atraso) {
  if (reconectando) return;
  reconectando = true;
  tentativas += 1;
  const espera = atraso ?? Math.min(30000, 1000 * 2 ** Math.min(tentativas, 5));
  setTimeout(async () => {
    reconectando = false;
    try {
      await conectar();
    } catch (erro) {
      console.error('[WhatsApp] falha ao reconectar:', erro.message);
      agendarReconexao();
    }
  }, espera);
}

export async function iniciarWhatsapp() {
  if (env.whatsapp.modo !== 'real') {
    console.log('[WhatsApp] modo SIMULAÇÃO: nenhuma mensagem real será enviada');
    return;
  }
  try {
    await conectar();
  } catch (erro) {
    console.error('[WhatsApp] falha ao iniciar:', erro.message);
    agendarReconexao();
  }
}

export function whatsappPronto() {
  return env.whatsapp.modo !== 'real' || estado === 'conectado';
}

export function statusWhatsapp() {
  const real = env.whatsapp.modo === 'real';
  return { modo: env.whatsapp.modo, estado: real ? estado : 'simulacao', conectado: whatsappPronto() };
}

export async function qrWhatsapp() {
  return qrAtual ? QRCode.toDataURL(qrAtual, { margin: 1, width: 320 }) : null;
}

export async function qrTerminal() {
  return qrAtual ? QRCode.toString(qrAtual, { type: 'terminal', small: true }) : null;
}

export async function desconectarWhatsapp() {
  if (env.whatsapp.modo !== 'real' || !sock) return;
  try {
    await sock.logout();
  } catch {
    // já estava desconectado
  }
  await limparSessao();
  estado = 'desconectado';
  qrAtual = null;
  agendarReconexao(1000);
}

export async function pausaEntreEnvios() {
  if (env.whatsapp.modo === 'real') await esperar(aleatorio(5000, 15000));
}

export async function enviarLembrete({ telefone, texto }) {
  if (env.whatsapp.modo !== 'real') {
    console.log(`[WhatsApp SIMULADO] para ${telefone}:\n${texto}\n`);
    return { id: `simulado-${Date.now()}-${telefone}` };
  }
  if (estado !== 'conectado') {
    throw new ErroWhatsapp('WhatsApp desconectado', { temporario: true });
  }

  try {
    const [resultado] = (await sock.onWhatsApp(`${telefone}@s.whatsapp.net`)) ?? [];
    if (!resultado?.exists) {
      throw new ErroWhatsapp('Este número não tem WhatsApp', { temporario: false, codigo: 'sem_whatsapp' });
    }
    await sock.sendPresenceUpdate('composing', resultado.jid);
    await esperar(aleatorio(2000, 4000));
    const mensagem = await sock.sendMessage(resultado.jid, { text: texto });
    await sock.sendPresenceUpdate('paused', resultado.jid);

    const id = mensagem?.key?.id;
    if (!id) throw new ErroWhatsapp('Envio sem id de mensagem', { temporario: true });
    return { id };
  } catch (erro) {
    if (erro instanceof ErroWhatsapp) throw erro;
    throw new ErroWhatsapp(erro.message, { temporario: true });
  }
}