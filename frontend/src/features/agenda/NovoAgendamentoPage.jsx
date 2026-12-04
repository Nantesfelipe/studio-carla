import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CircleCheck } from 'lucide-react';
import { api, ErroApi } from '../../lib/api.js';
import { useAuth } from '../../app/auth-context.js';
import { dataPorExtenso, ehDataValida, hojeNoEstudio, moeda } from '../../lib/formatar.js';
import AreaTexto from '../../components/AreaTexto.jsx';
import AvisoCelular from '../../components/AvisoCelular.jsx';
import Botao from '../../components/Botao.jsx';
import Campo from '../../components/Campo.jsx';
import SeletorCliente from './SeletorCliente.jsx';
import { ehErroDeBloqueio, somarMinutos, somarPrecos, textoDoBloqueio } from './agenda-utils.js';

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function agruparPorCategoria(servicos) {
  const grupos = [];
  for (const s of servicos) {
    let grupo = grupos.find((g) => g.categoria === s.categoria);
    if (!grupo) {
      grupo = { categoria: s.categoria, itens: [] };
      grupos.push(grupo);
    }
    grupo.itens.push(s);
  }
  return grupos;
}

function Criado({ agendamento: a, aoVoltar }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 desk:p-6">
      <div className="flex items-start gap-3">
        <CircleCheck size={24} className="mt-0.5 flex-none text-ok-fg" aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="font-serif text-[28px] font-semibold leading-tight">Agendado</h2>
          <p className="wrap-break-words text-muted">
            {a.cliente_nome} · {dataPorExtenso(a.data)}, {a.hora_inicio}
          </p>
        </div>
      </div>
      <AvisoCelular>
        Sem o celular de {a.cliente_nome}, não conseguimos enviar a confirmação por WhatsApp. Quando puder, que tal
        completar os dados dela?
      </AvisoCelular>
      <div className="flex flex-wrap gap-3">
        <Link
          to={`/clientes/${a.cliente_id}`}
          className="inline-flex h-12 items-center justify-center rounded-xl bg-plum px-5 text-[15px] font-semibold text-white hover:bg-plum-dark"
        >
          Completar dados agora
        </Link>
        <Botao variante="contorno" onClick={aoVoltar}>
          Voltar à agenda
        </Botao>
      </div>
    </div>
  );
}

export default function NovoAgendamentoPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { ehAdmin } = useAuth();

  const dataParam = params.get('data');
  const horaParam = params.get('hora');

  const [cliente, setCliente] = useState(null);
  const [data, setData] = useState(ehDataValida(dataParam) ? dataParam : hojeNoEstudio());
  const [hora, setHora] = useState(HORA.test(horaParam ?? '') ? horaParam : '09:00');
  const [escolhidos, setEscolhidos] = useState([]);
  const [observacoes, setObservacoes] = useState('');
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [bloqueio, setBloqueio] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [criado, setCriado] = useState(null);

  const servicosQ = useQuery({ queryKey: ['servicos'], queryFn: () => api('/servicos') });
  const disponiveis = (servicosQ.data ?? []).filter((s) => s.ativo && s.configurado);
  const selecionados = disponiveis.filter((s) => escolhidos.includes(s.id));
  const minutos = selecionados.reduce((soma, s) => soma + s.duracao_min, 0);
  const termina = minutos > 0 && HORA.test(hora) ? somarMinutos(hora, minutos) : null;

  const voltarParaAgenda = () => navigate(`/agenda?data=${data}`);

  function alternar(id) {
    setEscolhidos((atual) => (atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]));
  }

  function validar() {
    const e = {};
    if (!cliente) e.cliente = 'Escolha a cliente ou cadastre uma nova só com o nome';
    if (!ehDataValida(data)) e.data = 'Informe a data';
    if (!HORA.test(hora)) e.hora = 'Informe a hora';
    if (selecionados.length === 0) e.servicos = 'Escolha ao menos um serviço';
    else if (selecionados.every((s) => s.eh_adicional)) {
      e.servicos = 'Inclua um serviço principal (adicional não vai sozinho)';
    }
    return e;
  }

  async function enviar(forcar = false) {
    const e = validar();
    setErros(e);
    setErroGeral('');
    if (Object.keys(e).length > 0) return;

    const corpo = {
      ...(cliente.tipo === 'existente'
        ? { cliente_id: cliente.id }
        : {
            cliente_novo: {
              nome: cliente.nome.trim(),
              ...(cliente.telefone.trim() ? { telefone: cliente.telefone.trim() } : {}),
            },
          }),
      data,
      hora,
      servicos: selecionados.map((s) => s.id),
      ...(observacoes.trim() ? { observacoes: observacoes.trim() } : {}),
      ...(forcar ? { forcar_bloqueio: true } : {}),
    };

    setEnviando(true);
    setBloqueio('');
    try {
      const novo = await api('/agendamentos', { method: 'POST', corpo });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['agenda'] }),
        queryClient.invalidateQueries({ queryKey: ['resumo'] }),
        queryClient.invalidateQueries({ queryKey: ['clientes'] }),
      ]);
      if (ehAdmin && !novo.cliente_telefone) setCriado(novo);
      else navigate(`/agenda?data=${novo.data}`, { replace: true });
    } catch (erro) {
      if (ehAdmin && ehErroDeBloqueio(erro)) {
        setBloqueio(textoDoBloqueio(erro));
      } else {
        setErroGeral(erro.message);
        if (erro instanceof ErroApi) {
          const porCampo = {};
          for (const d of erro.detalhes ?? []) porCampo[d.campo] = d.mensagem;
          setErros({ telefone: porCampo['cliente_novo.telefone'], cliente: porCampo['cliente_novo.nome'] });
        }
      }
    } finally {
      setEnviando(false);
    }
  }

  if (criado) {
    return (
      <div className="mx-auto max-w-2xl">
        <Criado agendamento={criado} aoVoltar={() => navigate(`/agenda?data=${criado.data}`)} />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link to={`/agenda?data=${data}`} className="flex items-center gap-1.5 text-[13px] font-medium text-plum">
        <ArrowLeft size={16} aria-hidden="true" />
        Agenda
      </Link>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          enviar(false);
        }}
        className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-5 desk:p-6"
      >
        <h1 className="font-serif text-[32px] font-semibold leading-tight">Novo agendamento</h1>

        <SeletorCliente valor={cliente} aoMudar={setCliente} erro={erros.cliente} erroTelefone={erros.telefone} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo rotulo="Data" type="date" value={data} onChange={(e) => setData(e.target.value)} erro={erros.data} />
          <Campo rotulo="Hora" type="time" value={hora} onChange={(e) => setHora(e.target.value)} erro={erros.hora} />
        </div>

        <fieldset className="flex min-w-0 flex-col gap-2">
          <legend className="mb-1.5 text-[13px] font-medium">Serviços</legend>
          {servicosQ.isPending && <p className="text-[13px] text-muted">Carregando serviços...</p>}
          {servicosQ.isError && (
            <p role="alert" className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-[13px] text-bad-fg">
              {servicosQ.error.message}
            </p>
          )}
          {servicosQ.isSuccess && disponiveis.length === 0 && (
            <p className="rounded-xl bg-warn-bg px-3.5 py-2.5 text-[13px] text-warn-fg">
              Nenhum serviço com preço e duração definidos. Ajuste na página Serviços.
            </p>
          )}
          {agruparPorCategoria(disponiveis).map((grupo) => (
            <div key={grupo.categoria} className="flex flex-col gap-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">{grupo.categoria}</p>
              <ul className="divide-y divide-line rounded-xl border border-line">
                {grupo.itens.map((s) => (
                  <li key={s.id}>
                    <label className="flex cursor-pointer items-start gap-3 px-3.5 py-2.5 hover:bg-tint">
                      <input
                        type="checkbox"
                        checked={escolhidos.includes(s.id)}
                        onChange={() => alternar(s.id)}
                        className="mt-0.5 h-5 w-5 flex-none accent-plum"
                      />
                      <span className="min-w-0 flex-1 wrap-break-words">
                        {s.nome}
                        {s.eh_adicional && <span className="text-[13px] text-muted"> · adicional</span>}
                      </span>
                      <span className="flex-none whitespace-nowrap text-[13px] text-muted">
                        {moeda(s.preco)} · {s.duracao_min} min
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {erros.servicos && <p className="text-[13px] text-bad-fg">{erros.servicos}</p>}
          {selecionados.length > 0 && (
            <p className="text-[13px] text-muted">
              Previsto {moeda(somarPrecos(selecionados.map((s) => s.preco)))} · {minutos} min
              {termina ? ` · termina às ${termina}` : ''}
            </p>
          )}
        </fieldset>

        <AreaTexto
          rotulo="Observações (opcional)"
          value={observacoes}
          onChange={(e) => setObservacoes(e.target.value)}
          maxLength={500}
        />

        {erroGeral && (
          <p role="alert" className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-[13px] text-bad-fg">
            {erroGeral}
          </p>
        )}

        {bloqueio && (
          <div role="alert" className="flex flex-col items-start gap-3 rounded-xl bg-warn-bg px-3.5 py-3 text-warn-fg">
            <p className="text-[13px]">{bloqueio}</p>
            <Botao variante="contorno" carregando={enviando} onClick={() => enviar(true)}>
              Agendar mesmo assim
            </Botao>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <Botao type="submit" carregando={enviando}>
            Agendar
          </Botao>
          <Botao type="button" variante="contorno" disabled={enviando} onClick={voltarParaAgenda}>
            Cancelar
          </Botao>
        </div>
      </form>
    </div>
  );
}