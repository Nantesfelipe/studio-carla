import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { api } from '../../lib/api.js';
import { telefoneBonito } from '../../lib/formatar.js';
import Avatar from '../../components/Avatar.jsx';
import Chip from '../../components/Chip.jsx';
import Botao from '../../components/Botao.jsx';

const FILTROS = [
  { valor: '', rotulo: 'Todas' },
  { valor: 'ativa', rotulo: 'Ativas' },
  { valor: 'inativa', rotulo: 'Inativas' },
];
const LIMITE = 20;

export function ClienteVazio() {
  return (
    <div className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">
      Selecione uma cliente na lista ou cadastre uma nova.
    </div>
  );
}

export default function ClientesPage() {
  const { pathname } = useLocation();
  const detalheAberto = pathname.replace(/\/$/, '') !== '/clientes';

  const [texto, setTexto] = useState('');
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const espera = setTimeout(() => setBusca(texto.trim()), 300);
    return () => clearTimeout(espera);
  }, [texto]);

  const consulta = useInfiniteQuery({
    queryKey: ['clientes', 'lista', { busca, status }],
    queryFn: ({ pageParam }) =>
      api('/clientes', { params: { busca, status, pagina: pageParam, limite: LIMITE } }),
    initialPageParam: 1,
    getNextPageParam: (ultima) =>
      ultima.pagina * ultima.limite < Number(ultima.total) ? ultima.pagina + 1 : undefined,
    placeholderData: keepPreviousData,
  });

  const clientes = consulta.data?.pages.flatMap((p) => p.dados) ?? [];
  const total = consulta.data ? Number(consulta.data.pages[0].total) : null;

  return (
    <div className="mx-auto max-w-6xl">
      <header className={`mb-5 flex flex-wrap items-end justify-between gap-4 ${detalheAberto ? 'max-wide:hidden' : ''}`}>
        <div>
          <h1 className="font-serif text-4xl font-medium leading-tight desk:text-5xl">Clientes</h1>
          <p className="mt-0.5 text-[13px] text-muted">
            {total === null ? ' ' : `${total} ${total === 1 ? 'cadastrada' : 'cadastradas'}`}
          </p>
        </div>
        <Link
          to="/clientes/nova"
          className="hidden h-11 items-center gap-2 rounded-xl bg-plum px-4.5 font-semibold text-white hover:bg-plum-dark wide:flex"
        >
          <Plus size={18} aria-hidden="true" />
          Nova cliente
        </Link>
      </header>

      <div className="wide:grid wide:grid-cols-[minmax(280px,360px)_minmax(0,1fr)] wide:items-start wide:gap-6">
        <section
          aria-label="Lista de clientes"
          className={`overflow-hidden rounded-2xl border border-line bg-white ${detalheAberto ? 'max-wide:hidden' : ''}`}
        >
          <div className="p-4">
            <label htmlFor="busca" className="sr-only">
              Buscar cliente
            </label>
            <div className="flex h-12 items-center gap-2.5 rounded-xl border border-field bg-white px-3.5">
              <Search size={18} className="flex-none text-muted" aria-hidden="true" />
              <input
                id="busca"
                type="search"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder="Buscar por nome ou telefone"
                className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-muted"
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {FILTROS.map((f) => (
                <button
                  key={f.valor}
                  type="button"
                  onClick={() => setStatus(f.valor)}
                  aria-pressed={status === f.valor}
                  className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium ${
                    status === f.valor ? 'bg-plum text-white' : 'border border-line bg-white'
                  }`}
                >
                  {f.rotulo}
                </button>
              ))}
            </div>
          </div>

          {consulta.isPending && <p className="px-4 pb-5 text-center text-[13px] text-muted">Carregando...</p>}

          {consulta.isError && (
            <div role="alert" className="flex flex-col items-start gap-3 px-4 pb-5">
              <p className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-[13px] text-bad-fg">{consulta.error.message}</p>
              <Botao variante="contorno" onClick={() => consulta.refetch()}>
                Tentar de novo
              </Botao>
            </div>
          )}

          {consulta.isSuccess && clientes.length === 0 && (
            <p className="px-4 pb-5 text-center text-[13px] text-muted">
              {busca || status ? 'Nenhuma cliente encontrada.' : 'Nenhuma cliente cadastrada ainda.'}
            </p>
          )}

          {clientes.map((c) => (
            <NavLink
              key={c.id}
              to={`/clientes/${c.id}`}
              className={({ isActive }) =>
                `flex items-center gap-3 border-t border-line px-4 py-2.5 hover:bg-tint ${isActive ? 'bg-tint' : ''}`
              }
            >
              <Avatar nome={c.nome} inativa={c.status === 'inativa'} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{c.nome}</span>
                <span className="text-[13px] text-muted">{c.telefone ? telefoneBonito(c.telefone) : 'Sem celular'}</span>
              </span>
              {c.status === 'inativa' && <Chip>Inativa</Chip>}
              {c.status === 'pendente' && <Chip tom="aviso">Pendente</Chip>}
            </NavLink>
          ))}

          {consulta.hasNextPage && (
            <div className="border-t border-line p-3">
              <Botao
                variante="contorno"
                className="w-full"
                carregando={consulta.isFetchingNextPage}
                onClick={() => consulta.fetchNextPage()}
              >
                Carregar mais
              </Botao>
            </div>
          )}
        </section>

        <div className={detalheAberto ? '' : 'max-wide:hidden'}>
          <Outlet />
        </div>
      </div>

      {!detalheAberto && (
        <Link
          to="/clientes/nova"
          aria-label="Nova cliente"
          className="fixed bottom-22.5 right-5 flex h-14 w-14 items-center justify-center rounded-full bg-plum text-white shadow-[0_6px_16px_rgba(74,47,59,.28)] wide:hidden"
        >
          <Plus size={24} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}