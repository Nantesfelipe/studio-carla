import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { api } from '../../lib/api.js';
import {
  diaDoMes,
  diaSemanaAbreviado,
  ehDataValida,
  hojeNoEstudio,
  inicioDaSemana,
  mesEAno,
  periodoCurto,
  somarDias,
} from '../../lib/formatar.js';
import Botao from '../../components/Botao.jsx';
import AgendamentoDialog from './AgendamentoDialog.jsx';
import Grade from './Grade.jsx';
import { faixaDeHoras } from './agenda-utils.js';

const botaoIcone =
  'flex h-10 w-10 flex-none items-center justify-center rounded-xl border border-line bg-white text-ink hover:bg-tint';

export default function AgendaPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const hoje = hojeNoEstudio();
  const dataParam = params.get('data');
  const data = ehDataValida(dataParam) ? dataParam : hoje;
  const vista = params.get('vista') === 'dia' ? 'dia' : 'semana';

  const de = inicioDaSemana(data);
  const ate = somarDias(de, 6);
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(de, i));

  const [aberto, setAberto] = useState(null);

  const agendaQ = useQuery({
    queryKey: ['agenda', de, ate],
    queryFn: () => api('/agendamentos', { params: { de, ate } }),
    refetchInterval: 60_000,
  });
  const bloqueiosQ = useQuery({
    queryKey: ['bloqueios', de, ate],
    queryFn: () => api('/bloqueios', { params: { de, ate } }),
  });

  const criarNoHorario = (dia, hora) => navigate(`/agenda/novo?data=${dia}&hora=${hora}`);
  const ir = (novaData, novaVista = vista) => setParams({ data: novaData, vista: novaVista }, { replace: true });

  const erro = agendaQ.error ?? bloqueiosQ.error;
  const agendamentos = agendaQ.data ?? [];
  const bloqueios = bloqueiosQ.data ?? [];
  const faixa = faixaDeHoras(agendamentos, bloqueios);
  const doDia = agendamentos.filter((a) => a.data === data);
  const semana = vista === 'semana';

  return (
    <div className="@container mx-auto max-w-6xl">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <h1 className="font-serif text-3xl font-medium leading-tight @4xl:text-4xl">
            <span className={semana ? '@4xl:hidden' : ''}>{mesEAno(data)}</span>
            {semana && <span className="hidden @4xl:inline">{periodoCurto(de, ate)}</span>}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-label="Semana anterior" className={botaoIcone} onClick={() => ir(somarDias(data, -7))}>
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Próxima semana" className={botaoIcone} onClick={() => ir(somarDias(data, 7))}>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => ir(hoje)}
            className="h-10 rounded-xl border border-line bg-white px-3.5 font-medium hover:bg-tint"
          >
            Hoje
          </button>

          <div className="hidden rounded-xl border border-line bg-white p-0.5 @4xl:flex" role="group" aria-label="Visualização">
            {[
              ['dia', 'Dia'],
              ['semana', 'Semana'],
            ].map(([valor, rotulo]) => (
              <button
                key={valor}
                type="button"
                aria-pressed={vista === valor}
                onClick={() => ir(data, valor)}
                className={`rounded-lg px-3.5 py-1.5 font-medium ${vista === valor ? 'bg-plum text-white' : 'text-muted'}`}
              >
                {rotulo}
              </button>
            ))}
          </div>

          <Link
            to="/agenda/novo"
            className="hidden h-11 items-center gap-2 rounded-xl bg-plum px-4.5 font-semibold text-white hover:bg-plum-dark @4xl:flex"
          >
            <Plus size={18} aria-hidden="true" />
            Novo agendamento
          </Link>
        </div>
      </header>

      <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted" aria-label="Legenda">
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-rose bg-chip-bg" aria-hidden="true" />
          Agendado
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-ok-fg/40 bg-ok-bg" aria-hidden="true" />
          Confirmado
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-line bg-neutral-bg" aria-hidden="true" />
          Concluído
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-line bg-[repeating-linear-gradient(135deg,var(--color-neutral-bg)_0,var(--color-neutral-bg)_3px,#fff_3px,#fff_6px)]" aria-hidden="true" />
          Bloqueado
        </li>
      </ul>

      <p className="mb-3 text-[13px] text-muted">Toque em um horário vazio para agendar.</p>

      {erro && (
        <div role="alert" className="mb-3 flex max-w-sm flex-col items-start gap-3">
          <p className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-[13px] text-bad-fg">{erro.message}</p>
          <Botao
            variante="contorno"
            onClick={() => {
              agendaQ.refetch();
              bloqueiosQ.refetch();
            }}
          >
            Tentar de novo
          </Botao>
        </div>
      )}

      {(agendaQ.isPending || bloqueiosQ.isPending) && !erro && (
        <p role="status" className="text-muted">
          Carregando...
        </p>
      )}

      {agendaQ.isSuccess && bloqueiosQ.isSuccess && (
        <>
          <section aria-label="Agenda do dia" className={semana ? '@4xl:hidden' : ''}>
            <div className="mb-3 grid grid-cols-7 gap-0.5">
              {dias.map((dia) => {
                const selecionado = dia === data;
                const temAtendimento = agendamentos.some((a) => a.data === dia);
                return (
                  <button
                    key={dia}
                    type="button"
                    onClick={() => ir(dia)}
                    aria-pressed={selecionado}
                    aria-label={`${diaSemanaAbreviado(dia)}, dia ${diaDoMes(dia)}`}
                    className="flex min-w-0 flex-col items-center gap-1.5 py-1"
                  >
                    <span className="text-xs text-muted">{diaSemanaAbreviado(dia)}</span>
                    <span
                      className={`flex h-9.5 w-9.5 items-center justify-center rounded-full font-semibold ${
                        selecionado ? 'bg-plum text-white' : dia === hoje ? 'border border-plum' : ''
                      }`}
                    >
                      {diaDoMes(dia)}
                    </span>
                    <span className={`h-1 w-1 rounded-full ${temAtendimento ? 'bg-plum' : ''}`} aria-hidden="true" />
                  </button>
                );
              })}
            </div>

            {doDia.length === 0 && <p className="mb-3 text-center text-[13px] text-muted">Nenhum atendimento neste dia.</p>}

            <Grade
              dias={[data]}
              hoje={hoje}
              faixa={faixa}
              agendamentos={agendamentos}
              bloqueios={bloqueios}
              aoAbrir={setAberto}
              aoCriar={criarNoHorario}
            />
          </section>

          {semana && (
            <section aria-label="Agenda da semana" className="hidden @4xl:block">
              <Grade
                comCabecalho
                dias={dias}
                hoje={hoje}
                faixa={faixa}
                agendamentos={agendamentos}
                bloqueios={bloqueios}
                aoAbrir={setAberto}
                aoCriar={criarNoHorario}
              />
            </section>
          )}
        </>
      )}

      <Link
        to="/agenda/novo"
        aria-label="Novo agendamento"
        className="fixed bottom-22.5 right-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-plum text-white shadow-[0_6px_16px_rgba(74,47,59,.28)] @4xl:hidden"
      >
        <Plus size={24} aria-hidden="true" />
      </Link>

      <AgendamentoDialog aberto={Boolean(aberto)} agendamento={aberto} aoFechar={() => setAberto(null)} />
    </div>
  );
}