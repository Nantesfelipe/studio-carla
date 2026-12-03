import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, definirAoExpirar } from '../lib/api.js';
import { AuthContext } from './auth-context.js';

// A API pode devolver { usuario: {...} } ou o usuário direto.
const extrairUsuario = (resposta) => resposta?.usuario ?? resposta ?? null;

export default function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    definirAoExpirar(() => setUsuario(null));
    api('/auth/eu')
      .then((resposta) => setUsuario(extrairUsuario(resposta)))
      .catch(() => setUsuario(null))
      .finally(() => setCarregando(false));
  }, []);

  const entrar = useCallback(async (email, senha) => {
    const resposta = await api('/auth/login', { method: 'POST', corpo: { email, senha } });
    const logado = extrairUsuario(resposta);
    setUsuario(logado);
    return logado;
  }, []);

  const sair = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } finally {
      setUsuario(null);
    }
  }, []);

  const valor = useMemo(
    () => ({ usuario, carregando, entrar, sair, ehAdmin: usuario?.papel === 'admin' }),
    [usuario, carregando, entrar, sair]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}