import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { useAuth } from '../../app/auth-context.js';
import { agoraNoEstudio, dataPorExtenso, moeda, telefoneBonito } from '../../lib/formatar.js';
import AvisoCelular from '../../components/AvisoCelular.jsx';
import Botao from '../../components/Botao.jsx';
import Campo from '../../components/Campo.jsx';
import Chip from '../../components/Chip.jsx';
import Modal from '../../components/Modal.jsx';
import { lerPreco, precoParaTexto } from '../servicos/valores.js';

const ROTULO = {
  agendado: ['neutro', 'Agendado'],
  confirmado: ['ok', 'Confirmado'],
  concluido: ['ok', 'Concluído'],
  faltou: ['erro', 'Faltou'],
  cancelado: ['erro', 'Cancelado'],
};

function Conteudo({ agendamento: a, aoFechar }) {
  const queryClient = useQueryClient();
  const { ehAdmin } = useAuth();
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [concluindo, setConcluindo] = useState(false);
  const [valor, setValor] = useState(precoParaTexto(a.valor_previsto));

  const [tom, rotulo] = ROTULO[a.status] ?? ROTULO.agendado;
  const editavel = a.status === 'agendado' || a.status === 'confirmado';
  const jaComecou = `${a.data}T${a.hora_inicio}` <= agoraNoEstudio();

  async function mudar(status, extra = {}, pergunta) {
    if (pergunta && !window.confirm(pergunta)) return;
    setErro('');
    setOcupado(true);
    try {
      await api(`/agendamentos/${a.id}/status`, { method: 'PATCH', corpo: { status, ...extra } });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['agenda'] }),
        queryClient.invalidateQueries({ queryKey: ['resumo'] }),
      ]);
      aoFechar();
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  function concluir() {
    const lido = lerPreco(valor);
    if (lido.erro) {
      setErro(lido.erro);
      return;
    }
    mudar('concluido', { valor_cobrado: lido.valor });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Chip tom={tom}>{rotulo}</Chip>
        <span className="text-[13px] text-muted">
          {dataPorExtenso(a.data)}, {a.hora_inicio} – {a.hora_fim}
        </span>
      </div>

      <div>
        <Link to={`/clientes/${a.cliente_id}`} className="break-words text-lg font-semibold text-plum-dark hover:underline">
          {a.cliente_nome}
        </Link>
        <p className="text-[13px] text-muted">
          {a.cliente_telefone ? (
            <>
              {telefoneBonito(a.cliente_telefone)} ·{' '}
              <a href={`https://wa.me/${a.cliente_telefone}`} target="_blank" rel="noreferrer" className="text-plum hover:underline">
                WhatsApp
              </a>
            </>
          ) : (
            'Sem celular cadastrado'
          )}
        </p>
      </div>

      {ehAdmin && editavel && !a.cliente_telefone && (
        <AvisoCelular>
          Sem o celular de {a.cliente_nome}, não conseguimos enviar a confirmação por WhatsApp. Quando puder, que tal{' '}
          <Link to={`/clientes/${a.cliente_id}`} className="font-semibold underline">
            completar os dados dela
          </Link>
          ?
        </AvisoCelular>
      )}

      <ul className="divide-y divide-line rounded-xl border border-line bg-white">
        {a.servicos.map((s) => (
          <li key={s.id} className="flex items-baseline justify-between gap-3 px-3.5 py-2.5">
            <span className="min-w-0 break-words">{s.nome}</span>
            <span className="flex-none text-[13px] text-muted">
              {moeda(s.preco)} · {s.duracao_min} min
            </span>
          </li>
        ))}
        <li className="flex items-baseline justify-between gap-3 px-3.5 py-2.5 font-semibold">
          <span>{a.status === 'concluido' ? 'Valor cobrado' : 'Previsto'}</span>
          <span>{moeda(a.status === 'concluido' ? a.valor_cobrado : a.valor_previsto)}</span>
        </li>
      </ul>

      {a.observacoes && (
        <p className="break-words rounded-xl bg-tint px-3.5 py-2.5 text-[13px]">{a.observacoes}</p>
      )}

      {erro && (
        <p role="alert" className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-[13px] text-bad-fg">
          {erro}
        </p>
      )}

      {editavel && !concluindo && (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {a.status === 'agendado' && (
              <Botao carregando={ocupado} onClick={() => mudar('confirmado')}>
                Confirmar
              </Botao>
            )}
            <Botao
              variante="contorno"
              disabled={!jaComecou || ocupado}
              onClick={() => {
                setErro('');
                setConcluindo(true);
              }}
            >
              Concluir
            </Botao>
            <Botao
              variante="contorno"
              disabled={!jaComecou || ocupado}
              onClick={() => mudar('faltou', {}, `Marcar que ${a.cliente_nome} faltou?`)}
            >
              Faltou
            </Botao>
            <Botao
              variante="contorno"
              disabled={ocupado}
              onClick={() => mudar('cancelado', {}, `Cancelar o agendamento de ${a.cliente_nome}?`)}
            >
              Cancelar
            </Botao>
          </div>
          {!jaComecou && (
            <p className="text-xs text-muted">Concluir e marcar falta ficam disponíveis a partir do horário do atendimento.</p>
          )}
          <Link to={`/agenda/${a.id}/remarcar`} className="text-[13px] font-medium text-plum hover:underline">
            Remarcar este atendimento
          </Link>
        </div>
      )}

      {editavel && concluindo && (
        <div className="flex flex-col gap-3 rounded-xl border border-line bg-white p-3.5">
          <Campo
            rotulo="Valor cobrado (R$)"
            inputMode="decimal"
            autoComplete="off"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Botao carregando={ocupado} onClick={concluir}>
              Concluir atendimento
            </Botao>
            <Botao variante="contorno" disabled={ocupado} onClick={() => setConcluindo(false)}>
              Voltar
            </Botao>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AgendamentoDialog({ aberto, agendamento, aoFechar }) {
  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Agendamento">
      {agendamento && <Conteudo key={agendamento.id} agendamento={agendamento} aoFechar={aoFechar} />}
    </Modal>
  );
}