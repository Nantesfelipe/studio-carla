process.env.WHATSAPP_MODO = 'real';
const { iniciarWhatsapp, statusWhatsapp, qrTerminal, enviarLembrete } =
  await import('../integrations/whatsapp.js');

const telefoneTeste = process.argv[2];
await iniciarWhatsapp();

console.log('Aguardando conexão... (Ctrl+C para sair)');
let ultimoQr = null;
const inicio = Date.now();

while (Date.now() - inicio < 5 * 60 * 1000) {
  const { estado } = statusWhatsapp();
  if (estado === 'conectado') break;
  if (estado === 'aguardando_qr') {
    const qr = await qrTerminal();
    if (qr && qr !== ultimoQr) {
      ultimoQr = qr;
      console.clear();
      console.log('No celular: WhatsApp > Aparelhos conectados > Conectar um aparelho\n');
      console.log(qr);
    }
  }
  await new Promise((r) => setTimeout(r, 2000));
}

if (statusWhatsapp().estado !== 'conectado') {
  console.error('Tempo esgotado sem conexão.');
  process.exit(1);
}
console.log('Conectado!');

if (telefoneTeste) {
  const r = await enviarLembrete({ telefone: telefoneTeste, texto: 'Mensagem de teste do sistema.' });
  console.log('Enviado:', r);
}
await new Promise((r) => setTimeout(r, 3000));
process.exit(0);