function formatar(erro) {
  return erro.issues.flatMap((i) => {
    if (i.code === 'unrecognized_keys') {
      return i.keys.map((chave) => ({ campo: chave, mensagem: 'Campo não permitido' }));
    }
    return [{ campo: i.path.join('.'), mensagem: i.message }];
  });
}

export const validar = ({ params, body }) => (req, res, next) => {
  const erros = [];

  if (params) {
    const r = params.safeParse(req.params);
    if (r.success) req.params = r.data;
    else erros.push(...formatar(r.error));
  }

  if (body) {
    const r = body.safeParse(req.body);
    if (r.success) req.body = r.data;
    else erros.push(...formatar(r.error));
  }

  if (erros.length > 0) {
    return res.status(400).json({ erro: 'Dados inválidos', detalhes: erros });
  }
  next();
};