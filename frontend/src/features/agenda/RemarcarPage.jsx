import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../app/auth-context.js';
import { ehDataValida, moeda } from '../../lib/formatar.js';
import AreaTexto from '../../components/AreaTexto.jsx';
import Botao from '../../components/Botao.jsx';
import Campo from '../../components/Campo.jsx';
import { ehErroDeBloqueio, textoDoBloqueio } from './agenda-utils.js';

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function Formulario({ agendamento: a }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { ehAdmin } = useAuth();

  const [data, setData] = useState(a.data);
  const [hora, setHora] = useState(a.hora_inicio);
  const [observacoes, setObservacoes] = useState(a.observacoes ?? '');
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [bloqueio, setBloqueio] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(forcar = false) {
    const e = {};
    if (!ehDataValida(data)) e.data = 'Informe a data';
    if (!HORA.test(hora)) e.hora = 'Informe a hora';
    setErros(e);
    setErroGeral('');
    if (Object.keys(e).length > 0) return;

    setEnviando(true);
    setBloqueio('');
    try {
      await api(`/agendamentos/${a.id}`, {
        method: 'PUT',
        corpo: {
          data,
          hora,
          ...(observacoes.trim() ? { observacoes: observacoes.trim() } : {}),
          ...(forcar ? { forcar_bloqueio: true } : {}),
        },
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['agenda'] }),
        queryClient.invalidateQueries({ queryKey: ['resumo'] }),
        queryClient.invalidateQueries({ queryKey: ['agendamento'] }),
      ]);
      navigate(`/agenda?data=${data}`, { replace: true });
    } catch (erro) {
      if (ehAdmin && ehErroDeBloqueio(erro)) setBloqueio(textoDoBloqueio(erro));
      else setErroGeral(erro.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link to={`/agenda?data=${a.data}`} className="flex items-center gap-1.5 text-[13px] font-medium text-plum">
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
        <div>
          <h1 className="font-serif text-[32px] font-semibold leading-tight">Remarcar atendimento</h1>
          <p className="wrap-break-words text-muted">{a.cliente_nome}</p>
        </div>

        <ul className="divide-y divide-line rounded-xl border border-line">
          {a.servicos.map((s) => (
            <li key={s.id} className="flex items-baseline justify-between gap-3 px-3.5 py-2.5">
              <span className="min-w-0 wrap-break-words">{s.nome}</span>
              <span className="flex-none whitespace-nowrap text-[13px] text-muted">
                {moeda(s.preco)} · {s.duracao_min} min
              </span>
            </li>
          ))}
        </ul>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo rotulo="Nova data" type="date" value={data} onChange={(e) => setData(e.target.value)} erro={erros.data} />
          <Campo rotulo="Nova hora" type="time" value={hora} onChange={(e) => setHora(e.target.value)} erro={erros.hora} />
        </div>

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
              Remarcar mesmo assim
            </Botao>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <Botao type="submit" carregando={enviando}>
            Salvar novo horário
          </Botao>
          <Botao type="button" variante="contorno" disabled={enviando} onClick={() => navigate(`/agenda?data=${a.data}`)}>
            Cancelar
          </Botao>
        </div>
      </form>
    </div>
  );
}

export default function RemarcarPage() {
  const { id } = useParams();
  const consulta = useQuery({ queryKey: ['agendamento', id], queryFn: () => api(`/agendamentos/${id}`) });

  if (consulta.isPending) return <p role="status" className="text-muted">Carregando...</p>;

  if (consulta.isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <p className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-[13px] text-bad-fg">{consulta.error.message}</p>
        <Link to="/agenda" className="text-[13px] font-medium text-plum hover:underline">
          Voltar para a agenda
        </Link>
      </div>
    );
  }

  const a = consulta.data;
  if (a.status !== 'agendado' && a.status !== 'confirmado') {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="rounded-xl bg-warn-bg px-3.5 py-2.5 text-[13px] text-warn-fg">
          Só dá para remarcar atendimentos agendados ou confirmados.
        </p>
        <Link to="/agenda" className="text-[13px] font-medium text-plum hover:underline">
          Voltar para a agenda
        </Link>
      </div>
    );
  }

  return <Formulario key={a.id} agendamento={a} />;
}