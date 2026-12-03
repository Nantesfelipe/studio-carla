import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { useAuth } from '../../app/auth-context.js';
import Chip from '../../components/Chip.jsx';
import Botao from '../../components/Botao.jsx';
import { dataCurta, dataPorExtenso, diaCurto, diasEntre, horaDoEstudio, moeda } from '../../lib/formatar.js';

function chipDoAgendamento(item) {
  if (item.status === 'cancelado') return <Chip tom="erro">Cancelado</Chip>;
  if (item.status === 'faltou') return <Chip tom="erro">Faltou</Chip>;
  if (item.status === 'concluido') return <Chip tom="ok">Concluído</Chip>;

  const l = item.lembrete;
  if (!l) return <Chip>Sem lembrete</Chip>;
  switch (l.status) {
    case 'pendente':
      return <Chip tom="aviso">Envio às {horaDoEstudio(l.enviar_em)}</Chip>;
    case 'processando':
      return <Chip tom="aviso">Enviando...</Chip>;
    case 'enviado':
    case 'entregue':
      return <Chip tom="ok">Lembrete enviado</Chip>;
    case 'lido':
      return <Chip tom="ok">Lembrete lido</Chip>;
    case 'falhou':
      return <Chip tom="erro">Falha no envio</Chip>;
    default:
      return <Chip>Sem lembrete</Chip>;
  }
}

function chipDoRetorno(retorno, hoje) {
  if (retorno.atrasado) return <Chip tom="erro">Atrasado</Chip>;
  const dias = diasEntre(hoje, retorno.data_retorno);
  if (dias === 0) return <Chip tom="aviso">Hoje</Chip>;
  return <Chip tom="aviso">Em {dias} {dias === 1 ? 'dia' : 'dias'}</Chip>;
}

function chipWhatsapp(w) {
  if (!w) return null;
  if (!w.conectado) return <Chip tom="erro">WhatsApp desconectado</Chip>;
  if (w.modo === 'simulacao') return <Chip tom="aviso">WhatsApp em simulação</Chip>;
  return <Chip tom="ok">WhatsApp conectado</Chip>;
}

const nomesDosServicos = (servicos) => servicos.map((s) => s.nome).join(' + ');

function Cartao({ children, className = '' }) {
  return (
    <div className={`overflow-hidden rounded-[14px] border border-line bg-white ${className}`}>{children}</div>
  );
}

function Secao({ titulo, linkPara, linkTexto, children }) {
  return (
    <section>
      <div className="mb-2.5 flex items-baseline justify-between">
        <h2 className="font-serif text-[23px] font-semibold">{titulo}</h2>
        {linkPara && (
          <Link to={linkPara} className="text-[13px] font-medium text-plum hover:underline">
            {linkTexto}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Numero({ rotulo, valor }) {
  return (
    <Cartao className="p-3.5">
      <div className="text-xs text-muted">{rotulo}</div>
      <div className="font-serif text-[34px] font-semibold leading-tight text-plum">{valor}</div>
    </Cartao>
  );
}

function Vazio({ children }) {
  return <p className="px-3.5 py-5 text-center text-[13px] text-muted">{children}</p>;
}

function LinhaAgenda({ item, comDia }) {
  return (
    <div className="flex items-center gap-3 border-t border-line px-3.5 py-3 first:border-t-0">
      <div className={`flex-none font-serif text-xl font-semibold ${comDia ? 'w-22' : 'w-12.5'}`}>
        {comDia && <div className="font-sans text-xs font-medium text-muted">{diaCurto(item.data)}</div>}
        {item.hora_inicio}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{item.cliente_nome}</div>
        <div className="truncate text-[13px] text-muted">{nomesDosServicos(item.servicos)}</div>
      </div>
      {chipDoAgendamento(item)}
    </div>
  );
}

export default function InicioPage() {
  const { usuario } = useAuth();
  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['resumo'],
    queryFn: () => api('/resumo'),
    refetchInterval: 60_000,
  });

  if (isPending) {
    return (
      <p role="status" className="text-muted">
        Carregando...
      </p>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="flex max-w-sm flex-col items-start gap-3">
        <p className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-[13px] text-bad-fg">{error.message}</p>
        <Botao variante="contorno" onClick={() => refetch()} carregando={isFetching}>
          Tentar de novo
        </Botao>
      </div>
    );
  }

  const { totais, hoje, proximos, retornos_pendentes: retornos, lembretes_semana: lembretes } = data;
  const primeiroNome = (usuario.nome ?? '').split(' ')[0] || 'bem-vinda';
  const enviados = (lembretes.enviado ?? 0) + (lembretes.entregue ?? 0) + (lembretes.lido ?? 0);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] text-muted">{dataPorExtenso(data.data_hoje)}</p>
          <h1 className="font-serif text-4xl font-medium leading-tight desk:text-5xl">Olá, {primeiroNome}</h1>
        </div>
        {chipWhatsapp(data.whatsapp)}
      </header>

      <div className="grid grid-cols-2 gap-3 desk:grid-cols-4">
        <Numero rotulo="Atendimentos hoje" valor={totais.agendamentos_hoje} />
        <Numero rotulo="Previsto hoje" valor={moeda(totais.valor_previsto_hoje)} />
        <Numero rotulo="Atendimentos na semana" valor={totais.agendamentos_semana} />
        <Numero rotulo="Clientes ativas" valor={totais.clientes_ativas} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 desk:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] desk:items-start">
        <div className="flex flex-col gap-6">
          <Secao titulo="Agenda de hoje" linkPara="/agenda" linkTexto="Ver agenda">
            <Cartao>
              {hoje.length === 0 ? (
                <Vazio>Nenhum atendimento hoje.</Vazio>
              ) : (
                hoje.map((item) => <LinhaAgenda key={item.id} item={item} />)
              )}
            </Cartao>
          </Secao>

          <Secao titulo="Próximos dias">
            <Cartao>
              {proximos.length === 0 ? (
                <Vazio>Nada agendado para os próximos dias.</Vazio>
              ) : (
                proximos.map((item) => <LinhaAgenda key={item.id} item={item} comDia />)
              )}
            </Cartao>
          </Secao>
        </div>

        <div className="flex flex-col gap-6">
          <Secao titulo="Retornos pendentes" linkPara="/clientes" linkTexto="Ver todos">
            <Cartao>
              {retornos.itens.length === 0 ? (
                <Vazio>Nenhum retorno pendente.</Vazio>
              ) : (
                retornos.itens.map((r) => (
                  <div key={r.id} className="flex items-center gap-3 border-t border-line px-3.5 py-3 first:border-t-0">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{r.cliente}</div>
                      <div className="text-[13px] text-muted">Previsto para {dataCurta(r.data_retorno)}</div>
                    </div>
                    {chipDoRetorno(r, data.data_hoje)}
                  </div>
                ))
              )}
            </Cartao>
            {retornos.total > retornos.itens.length && (
              <p className="mt-2 text-[13px] text-muted">
                Mostrando {retornos.itens.length} de {retornos.total} retornos.
              </p>
            )}
          </Secao>

          <Secao titulo="Lembretes da semana">
            <Cartao className="grid grid-cols-3 divide-x divide-line text-center">
              <div className="p-3.5">
                <div className="font-serif text-2xl font-semibold text-ok-fg">{enviados}</div>
                <div className="text-xs text-muted">Enviados</div>
              </div>
              <div className="p-3.5">
                <div className="font-serif text-2xl font-semibold text-warn-fg">{lembretes.pendente ?? 0}</div>
                <div className="text-xs text-muted">Agendados</div>
              </div>
              <div className="p-3.5">
                <div className="font-serif text-2xl font-semibold text-bad-fg">{lembretes.falhou ?? 0}</div>
                <div className="text-xs text-muted">Com falha</div>
              </div>
            </Cartao>
          </Secao>
        </div>
      </div>
    </div>
  );
}