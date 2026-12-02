import { statusWhatsapp, qrWhatsapp, desconectarWhatsapp } from '../integrations/whatsapp.js';

export function status(req, res) {
  res.json(statusWhatsapp());
}

export async function qr(req, res) {
  res.json({ qr: await qrWhatsapp() });
}

export async function desconectar(req, res) {
  await desconectarWhatsapp();
  res.status(204).end();
}