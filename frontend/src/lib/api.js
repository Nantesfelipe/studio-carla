export class ErroApi extends Error {
  constructor(mensagem, status, detalhes) {
    super(mensagem);
    this.status = status;
    this.detalhes = detalhes ?? null;
  }
}

let aoExpirar = null;
export function definirAoExpirar(funcao) {
  aoExpirar = funcao;
}

export async function api(caminho, { method = 'GET', corpo, params } = {}) {
  let url = `/api${caminho}`;

  if (params) {
    const busca = new URLSearchParams();
    for (const [chave, valor] of Object.entries(params)) {
      if (valor !== undefined && valor !== null && valor !== '') busca.set(chave, valor);
    }
    const texto = busca.toString();
    if (texto) url += `?${texto}`;
  }

  let resposta;
  try {
    resposta = await fetch(url, {
      method,
      credentials: 'include',
      headers: corpo !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new ErroApi('Sem conexão com o servidor. Verifique a internet e tente de novo.', 0);
  }

  if (resposta.status === 204) return null;

    const dados = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    if (resposta.status === 401 && aoExpirar && caminho !== '/auth/login') aoExpirar();
    throw new ErroApi(dados?.erro ?? 'Algo deu errado. Tente novamente.', resposta.status, dados?.detalhes);
  }

  return dados;
}