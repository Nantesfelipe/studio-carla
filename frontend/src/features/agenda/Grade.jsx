import { diaDoMes, diaSemanaAbreviado } from '../../lib/formatar.js';
import { PX_HORA, horaDoToque, posicao, textoDosServicos } from './agenda-utils.js';

const COR = {
  agendado: 'border-rose bg-chip-bg text-ink',
  confirmado: 'border-ok-fg/40 bg-ok-bg text-ok-fg',
  concluido: 'border-line bg-neutral-bg text-neutral-fg',
  faltou: 'border-bad-fg/40 bg-bad-bg text-bad-fg',
};

const LINHAS =
  'bg-[repeating-linear-gradient(to_bottom,var(--color-line)_0,var(--color-line)_1px,transparent_1px,transparent_56px)]';
const HACHURA =
  'bg-[repeating-linear-gradient(135deg,var(--color-neutral-bg)_0,var(--color-neutral-bg)_3px,#fff_3px,#fff_6px)]';

function Bloqueio({ bloqueio, faixa }) {
  const diaInteiro = bloqueio.dia_inteiro || !bloqueio.hora_inicio;
  const estilo = diaInteiro
    ? { top: 0, height: '100%' }
    : (() => {
        const { top, altura } = posicao(bloqueio.hora_inicio, bloqueio.hora_fim, faixa);
        return { top, height: altura };
      })();
  return (
    <div
      className={`absolute inset-x-0 overflow-hidden border-y border-line px-2 py-1 text-xs text-neutral-fg ${HACHURA}`}
      style={estilo}
    >
      <span className="block truncate font-medium">{bloqueio.motivo}</span>
      <span className="sr-only">bloqueado</span>
    </div>
  );
}

function Atendimento({ agendamento: a, faixa, aoAbrir }) {
  const { top, altura } = posicao(a.hora_inicio, a.hora_fim, faixa);
  const servicos = textoDosServicos(a.servicos);
  return (
    <button
      type="button"
      onClick={() => aoAbrir(a)}
      aria-label={`${a.hora_inicio} ${a.cliente_nome}, ${servicos}, ${a.status}`}
      style={{ top, height: altura }}
      className={`absolute inset-x-1 z-10 overflow-hidden rounded-lg border px-2 py-1 text-left text-xs leading-tight hover:brightness-95 ${COR[a.status] ?? COR.agendado}`}
    >
      {altura < 40 ? (
        <span className="block truncate">
          <b className="font-semibold">{a.cliente_nome}</b> · {servicos}
        </span>
      ) : (
        <>
          <span className="block truncate font-semibold">{a.cliente_nome}</span>
          <span className="block truncate">{servicos}</span>
          <span className="block truncate opacity-80">
            {a.hora_inicio} – {a.hora_fim}
          </span>
        </>
      )}
    </button>
  );
}

export default function Grade({ dias, hoje, faixa, agendamentos, bloqueios, aoAbrir, aoCriar, comCabecalho }) {
  const horas = Array.from({ length: faixa.fim - faixa.ini }, (_, i) => faixa.ini + i);
  const colunas = { gridTemplateColumns: `3.25rem repeat(${dias.length}, minmax(0, 1fr))` };

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      {comCabecalho && (
        <div className="grid border-b border-line" style={colunas}>
          <div />
          {dias.map((dia) => (
            <div key={dia} className="flex flex-col items-center gap-1 border-l border-line py-2">
              <span className="text-xs text-muted">{diaSemanaAbreviado(dia)}</span>
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                  dia === hoje ? 'bg-plum text-white' : ''
                }`}
              >
                {diaDoMes(dia)}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="grid" style={colunas}>
        <div>
          {horas.map((h) => (
            <div key={h} className="pr-2 pt-0.5 text-right text-xs text-muted" style={{ height: PX_HORA }}>
              {String(h).padStart(2, '0')}:00
            </div>
          ))}
        </div>

        {dias.map((dia) => (
          <div
            key={dia}
            data-dia={dia}
            className={`relative border-l border-line ${LINHAS} ${aoCriar ? 'cursor-pointer' : ''}`}
            style={{ height: horas.length * PX_HORA }}
            onClick={(e) => {
              // só conta o toque no fundo da coluna, não em atendimentos ou bloqueios
              if (!aoCriar || e.target !== e.currentTarget) return;
              const topo = e.currentTarget.getBoundingClientRect().top;
              aoCriar(dia, horaDoToque(e.clientY - topo, faixa));
            }}
          >
            {bloqueios
              .filter((b) => b.data_inicio <= dia && b.data_fim >= dia)
              .map((b) => (
                <Bloqueio key={`${b.id}-${dia}`} bloqueio={b} faixa={faixa} />
              ))}
            {agendamentos
              .filter((a) => a.data === dia)
              .map((a) => (
                <Atendimento key={a.id} agendamento={a} faixa={faixa} aoAbrir={aoAbrir} />
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}