import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Plus } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../app/auth-context.js';
import { moeda } from '../../lib/formatar.js';
import Botao from '../../components/Botao.jsx';
import Chip from '../../components/Chip.jsx';
import ServicoDialog from './ServicoDialog.jsx';
import { duracaoParaTexto, lerPrecoEDuracao, precoParaTexto } from './valores.js';

// A tabela só aparece quando o CARTÃO tem pelo menos 896 px de largura;
// abaixo disso cada serviço vira um bloco (como no celular).
const COLUNAS = '@4xl:grid-cols-[minmax(0,1fr)_130px_130px_140px_160px]';

function CaixaValor({ prefixo, sufixo, rotulo, ...props }) {
  return (
    <div className="flex h-11 items-center gap-2 rounded-xl border border-field bg-white px-3 focus-within:outline-2 focus-within:outline-plum">
      {prefixo && <span className="text-[13px] text-muted">{prefixo}</span>}
      <input
        aria-label={rotulo}
        autoComplete="off"
        className="w-full min-w-0 bg-transparent text-ink outline-none placeholder:text-muted disabled:opacity-60"
        {...props}
      />
      {sufixo && <span className="text-[13px] text-muted">{sufixo}</span>}
    </div>
  );
}

function SituacaoChip({ servico }) {
  if (!servico.ativo) return <Chip>Inativo</Chip>;
  if (servico.configurado) return <Chip tom="ok">Pronto</Chip>;
  return <Chip tom="aviso">Falta configurar</Chip>;
}

function LinhaServico({ servico: s, editavel, aoAbrirDetalhes }) {
  const queryClient = useQueryClient();
  const [preco, setPreco] = useState(precoParaTexto(s.preco));
  const [duracao, setDuracao] = useState(duracaoParaTexto(s.duracao_min));
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  const alterado =
    preco.trim() !== precoParaTexto(s.preco) || duracao.trim() !== duracaoParaTexto(s.duracao_min);

  async function salvar() {
    const lido = lerPrecoEDuracao(preco, duracao);
    if (lido.erro) {
      setErro(lido.erro);
      return;
    }
    setErro('');
    setSalvando(true);
    try {
      await api(`/servicos/${s.id}`, {
        method: 'PUT',
        corpo: {
          categoria_id: s.categoria_id,
          nome: s.nome,
          descricao: s.descricao,
          preco: lido.preco,
          duracao_min: lido.duracao_min,
          eh_adicional: s.eh_adicional,
          ordem: s.ordem,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ['servicos'] });
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  const apagado = s.ativo ? '' : 'opacity-70';

  return (
    <div className={`grid grid-cols-2 items-center gap-x-3 gap-y-2 border-t border-line py-3 ${COLUNAS} ${apagado}`}>
      <div className="col-span-2 min-w-0 @4xl:col-span-1">
        <span className="font-medium">{s.nome}</span>
        {s.eh_adicional && (
          <span className="ml-2 rounded-full bg-chip-bg px-2 py-0.5 text-[11px] font-medium text-plum-dark">
            adicional
          </span>
        )}
        {s.descricao && <p className="text-[13px] text-muted">{s.descricao}</p>}
      </div>

      {editavel ? (
        <>
          <CaixaValor
            prefixo="R$"
            rotulo={`Preço de ${s.nome}`}
            inputMode="decimal"
            placeholder="0,00"
            value={preco}
            disabled={!s.ativo}
            onChange={(e) => setPreco(e.target.value)}
          />
          <CaixaValor
            sufixo="min"
            rotulo={`Duração de ${s.nome}`}
            inputMode="numeric"
            placeholder="0"
            value={duracao}
            disabled={!s.ativo}
            onChange={(e) => setDuracao(e.target.value)}
          />
        </>
      ) : (
        <>
          <span>{s.preco === null ? '—' : moeda(s.preco)}</span>
          <span>{s.duracao_min === null ? '—' : `${s.duracao_min} min`}</span>
        </>
      )}

      <div>
        <SituacaoChip servico={s} />
      </div>

      <div className="flex justify-end gap-2">
        {editavel && alterado && (
          <Botao className="h-10! px-4! text-sm!" carregando={salvando} onClick={salvar}>
            Salvar
          </Botao>
        )}
        {editavel && (
          <Botao variante="contorno" className="h-10! px-4! text-sm!" onClick={() => aoAbrirDetalhes(s)}>
            Detalhes
          </Botao>
        )}
      </div>

      {erro && (
        <p role="alert" className="col-span-full text-[13px] text-bad-fg">
          {erro}
        </p>
      )}
    </div>
  );
}

export default function ServicosPage() {
  const { ehAdmin } = useAuth();
  const [dialogo, setDialogo] = useState({ aberto: false, servico: null });

  const servicosQ = useQuery({
    queryKey: ['servicos'],
    queryFn: () => api('/servicos', { params: { incluirInativos: 'true' } }),
  });
  const categoriasQ = useQuery({
    queryKey: ['categorias'],
    queryFn: () => api('/categorias'),
  });

  if (servicosQ.isPending || categoriasQ.isPending) {
    return (
      <p role="status" className="text-muted">
        Carregando...
      </p>
    );
  }

  const erro = servicosQ.error ?? categoriasQ.error;
  if (erro) {
    return (
      <div role="alert" className="flex max-w-sm flex-col items-start gap-3">
        <p className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-[13px] text-bad-fg">{erro.message}</p>
        <Botao
          variante="contorno"
          onClick={() => {
            servicosQ.refetch();
            categoriasQ.refetch();
          }}
        >
          Tentar de novo
        </Botao>
      </div>
    );
  }

  const servicos = servicosQ.data;
  const categorias = categoriasQ.data;
  const ativos = servicos.filter((s) => s.ativo);
  const faltam = ativos.filter((s) => !s.configurado).length;

  const abrir = (servico) => setDialogo({ aberto: true, servico });
  const fechar = () => setDialogo((d) => ({ ...d, aberto: false }));

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-medium leading-tight desk:text-5xl">Serviços e preços</h1>
          <p className="mt-1 text-[13px] text-muted desk:text-sm">
            {ehAdmin
              ? 'Defina preço e duração para liberar cada serviço na agenda.'
              : 'Consulta dos serviços, preços e durações.'}
          </p>
        </div>
        {ehAdmin && (
          <button
            type="button"
            onClick={() => abrir(null)}
            className="flex h-11 items-center gap-2 rounded-xl bg-plum px-4.5 font-semibold text-white hover:bg-plum-dark"
          >
            <Plus size={18} aria-hidden="true" />
            Novo serviço
          </button>
        )}
      </header>

      {ehAdmin && faltam > 0 && (
        <div role="status" className="flex items-center gap-3.5 rounded-[14px] bg-warn-bg px-4.5 py-3.5 text-warn-fg">
          <AlertCircle size={22} className="flex-none" aria-hidden="true" />
          <p>
            <b className="font-semibold">
              {faltam} de {ativos.length} {ativos.length === 1 ? 'serviço' : 'serviços'}
            </b>{' '}
            {faltam === 1 ? 'ainda está' : 'ainda estão'} sem preço e duração. Eles só aparecem no
            agendamento depois de configurados.
          </p>
        </div>
      )}

      {categorias.map((categoria) => {
        const lista = servicos.filter((s) => s.categoria_id === categoria.id);
        if (lista.length === 0 && !ehAdmin) return null;
        const quantos = lista.filter((s) => s.ativo).length;
        return (
          <section key={categoria.id} className="@container rounded-2xl border border-line bg-white p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-serif text-[26px] font-semibold leading-tight">{categoria.nome}</h2>
              <span className="flex-none text-[13px] text-muted">
                {quantos} {quantos === 1 ? 'serviço' : 'serviços'}
              </span>
            </div>

            {lista.length > 0 && (
              <div className={`mt-2 hidden gap-x-3 pb-1 text-xs font-medium text-muted @4xl:grid ${COLUNAS}`}>
                <span>Serviço</span>
                <span>Preço</span>
                <span>Duração</span>
                <span>Situação</span>
                <span />
              </div>
            )}

            {lista.length === 0 && <p className="py-4 text-[13px] text-muted">Nenhum serviço nesta categoria.</p>}

            {lista.map((s) => (
              <LinhaServico
                key={`${s.id}-${s.preco}-${s.duracao_min}-${s.ativo}`}
                servico={s}
                editavel={ehAdmin}
                aoAbrirDetalhes={abrir}
              />
            ))}
          </section>
        );
      })}

      {ehAdmin && (
        <ServicoDialog
          aberto={dialogo.aberto}
          servico={dialogo.servico}
          categorias={categorias}
          aoFechar={fechar}
        />
      )}
    </div>
  );
}