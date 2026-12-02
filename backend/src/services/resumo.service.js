import * as repo from '../repositories/resumo.repository.js';
import * as agendamentosRepo from '../repositories/agendamentos.repository.js';
import { statusWhatsapp } from '../integrations/whatsapp.js';

export async function obter(papel) {
  const datas = await repo.datasBase();

  const [semana, retornos, clientesAtivas] = await Promise.all([
    agendamentosRepo.listar({ de: datas.hoje, ate: datas.em6dias }),
    repo.retornosPendentes(10),
    repo.contarClientesAtivas(),
  ]);

  const lembretes = await repo.lembretesDosAgendamentos(semana.map((a) => a.id));
  const lembretePorAgendamento = new Map(lembretes.map((l) => [l.agendamento_id, l]));

  const agenda = semana.map((a) => {
    const l = lembretePorAgendamento.get(a.id);
    return {
      ...a,
      lembrete: l
        ? { status: l.status, enviar_em: l.enviar_em, motivo_ignorado: l.motivo_ignorado }
        : null,
    };
  });

  const hoje = agenda.filter((a) => a.data === datas.hoje);
  const proximos = agenda.filter((a) => a.data > datas.hoje && a.data <= datas.em2dias);

  const lembretesSemana = {};
  for (const l of lembretes) {
    lembretesSemana[l.status] = (lembretesSemana[l.status] ?? 0) + 1;
  }

  // Soma em centavos para não acumular erro de arredondamento.
  const centavos = hoje
    .filter((a) => a.status !== 'faltou')
    .reduce((soma, a) => soma + Math.round(Number(a.valor_previsto ?? 0) * 100), 0);

  let whatsapp = null;
  if (papel === 'admin') {
    const s = await statusWhatsapp();
    whatsapp = { modo: s.modo, estado: s.estado, conectado: s.conectado };
  }

  return {
    data_hoje: datas.hoje,
    hoje,
    proximos,
    retornos_pendentes: retornos,
    lembretes_semana: lembretesSemana,
    totais: {
      agendamentos_hoje: hoje.length,
      agendamentos_semana: agenda.length,
      valor_previsto_hoje: (centavos / 100).toFixed(2),
      clientes_ativas: clientesAtivas,
    },
    whatsapp,
  };
}