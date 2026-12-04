import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, UserRound } from 'lucide-react';
import { api } from '../../lib/api.js';
import { telefoneBonito } from '../../lib/formatar.js';
import Campo from '../../components/Campo.jsx';

// valor: null | { tipo: 'existente', id, nome, telefone } | { tipo: 'nova', nome, telefone }
export default function SeletorCliente({ valor, aoMudar, erro, erroTelefone }) {
  const [texto, setTexto] = useState('');
  const [busca, setBusca] = useState('');

  useEffect(() => {
    const espera = setTimeout(() => setBusca(texto.trim()), 250);
    return () => clearTimeout(espera);
  }, [texto]);

  const consulta = useQuery({
    queryKey: ['clientes', 'busca', busca],
    queryFn: () => api('/clientes', { params: { busca, status: 'ativa', limite: 6 } }),
    enabled: !valor && busca.length >= 2,
  });

  if (valor) {
    const nova = valor.tipo === 'nova';
    return (
      <div className="flex flex-col gap-3">
        <span className="text-[13px] font-medium">Cliente</span>
        <div className="flex items-center gap-3 rounded-xl border border-field bg-white px-3.5 py-2.5">
          <UserRound size={18} className="flex-none text-plum" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{valor.nome}</p>
            <p className="text-[13px] text-muted">
              {nova ? 'Nova cliente' : valor.telefone ? telefoneBonito(valor.telefone) : 'Sem celular cadastrado'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setTexto('');
              setBusca('');
              aoMudar(null);
            }}
            className="flex-none text-[13px] font-medium text-plum hover:underline"
          >
            Trocar
          </button>
        </div>
        {nova && (
          <Campo
            rotulo="Celular (opcional)"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            placeholder="(67) 99111-2222"
            value={valor.telefone}
            onChange={(e) => aoMudar({ ...valor, telefone: e.target.value })}
            erro={erroTelefone}
          />
        )}
        {nova && !valor.telefone.trim() && (
          <p className="-mt-1 text-xs text-muted">Pode deixar em branco: a ficha dela se completa depois.</p>
        )}
      </div>
    );
  }

  const nome = texto.trim();
  const achadas = consulta.data?.dados ?? [];
  const mostrar = nome.length >= 2;

  return (
    <div className="flex flex-col gap-2">
      <Campo
        rotulo="Cliente"
        autoComplete="off"
        placeholder="Digite o nome da cliente"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        erro={erro}
      />
      {mostrar && (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
          {achadas.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => aoMudar({ tipo: 'existente', id: c.id, nome: c.nome, telefone: c.telefone })}
                className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-tint"
              >
                <span className="min-w-0 truncate font-medium">{c.nome}</span>
                <span className="flex-none text-[13px] text-muted">
                  {c.telefone ? telefoneBonito(c.telefone) : 'Sem celular'}
                </span>
              </button>
            </li>
          ))}
          {consulta.isFetching && achadas.length === 0 && (
            <li className="px-3.5 py-2.5 text-[13px] text-muted">Procurando...</li>
          )}
          <li>
            <button
              type="button"
              onClick={() => aoMudar({ tipo: 'nova', nome, telefone: '' })}
              className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left font-medium text-plum-dark hover:bg-tint"
            >
              <Plus size={16} className="flex-none" aria-hidden="true" />
              <span className="min-w-0 wrap-break-words">Nova cliente: {nome}</span>
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}