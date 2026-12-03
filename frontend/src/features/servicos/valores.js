export const precoParaTexto = (preco) =>
  preco === null || preco === undefined ? '' : String(preco).replace('.', ',');

export const duracaoParaTexto = (duracao) =>
  duracao === null || duracao === undefined ? '' : String(duracao);

// Preço e duração andam juntos: os dois preenchidos ou os dois vazios.
// Retorna { preco, duracao_min } prontos para a API, ou { campo, erro }.
export function lerPrecoEDuracao(precoTexto, duracaoTexto) {
  const p = precoTexto.trim();
  const d = duracaoTexto.trim();

  if (p === '' && d === '') return { preco: null, duracao_min: null };
  if (p === '' || d === '') {
    return { campo: p === '' ? 'preco' : 'duracao_min', erro: 'Informe preço e duração juntos' };
  }

  if (!/^\d{1,5}([.,]\d{1,2})?$/.test(p)) {
    return { campo: 'preco', erro: 'Preço inválido (ex.: 45,00)' };
  }
  if (!/^\d{1,4}$/.test(d)) {
    return { campo: 'duracao_min', erro: 'Duração em minutos (ex.: 45)' };
  }

  const preco = Number(p.replace(',', '.'));
  const duracao = Number(d);
  if (preco > 99999.99) return { campo: 'preco', erro: 'Preço muito alto' };
  if (duracao < 1 || duracao > 1440) {
    return { campo: 'duracao_min', erro: 'A duração deve ficar entre 1 e 1440 minutos' };
  }
  return { preco, duracao_min: duracao };
}

// Um valor em reais digitado (ex.: '60,00'). Retorna { valor } ou { erro }.
export function lerPreco(texto) {
  const t = texto.trim();
  if (!/^\d{1,8}([.,]\d{1,2})?$/.test(t)) return { erro: 'Valor inválido (ex.: 60,00)' };
  return { valor: Number(t.replace(',', '.')) };
}
