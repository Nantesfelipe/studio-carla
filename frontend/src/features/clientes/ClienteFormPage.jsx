import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft } from 'lucide-react';
import { api, ErroApi } from '../../lib/api.js';
import { useAuth } from '../../app/auth-context.js';
import { telefoneBonito } from '../../lib/formatar.js';
import AvisoCelular from '../../components/AvisoCelular.jsx';
import Avatar from '../../components/Avatar.jsx';
import AreaTexto from '../../components/AreaTexto.jsx';
import Botao from '../../components/Botao.jsx';
import Campo from '../../components/Campo.jsx';
import Chip from '../../components/Chip.jsx';

const celularValido = (valor) => /^(55)?\d{2}9\d{8}$/.test(valor.replace(/\D/g, ''));

const esquema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome'),
  telefone: z
    .string()
    .refine((v) => v.trim() === '' || celularValido(v), 'Informe um celular com DDD (ex.: 67 99111-2222)'),
  data_nascimento: z.string(),
  alergias_obs: z.string().max(500, 'Máximo de 500 caracteres'),
  observacoes: z.string().max(1000, 'Máximo de 1000 caracteres'),
  consentimento_whatsapp: z.boolean(),
});

const CAMPOS = Object.keys(esquema.shape);

const valoresIniciais = (c) => ({
  nome: c?.nome ?? '',
  telefone: c ? telefoneBonito(c.telefone) : '',
  data_nascimento: c?.data_nascimento ?? '',
  alergias_obs: c?.alergias_obs ?? '',
  observacoes: c?.observacoes ?? '',
  consentimento_whatsapp: c?.consentimento_whatsapp ?? true,
});

function Formulario({ cliente }) {
  const editando = Boolean(cliente);
  const { ehAdmin } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [erroApi, setErroApi] = useState('');
  const [salvo, setSalvo] = useState(false);
  const [mudandoStatus, setMudandoStatus] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(esquema), defaultValues: valoresIniciais(cliente) });

  function atualizarListas() {
    queryClient.invalidateQueries({ queryKey: ['clientes'] });
    queryClient.invalidateQueries({ queryKey: ['cliente'] });
    queryClient.invalidateQueries({ queryKey: ['agenda'] });
    queryClient.invalidateQueries({ queryKey: ['resumo'] });
  }

  async function aoEnviar(valores) {
    setErroApi('');
    setSalvo(false);

    const corpo = {
      nome: valores.nome.trim(),
      telefone: valores.telefone.trim(),
      data_nascimento: valores.data_nascimento || null,
      observacoes: valores.observacoes.trim() || null,
      consentimento_whatsapp: valores.consentimento_whatsapp,
      ...(ehAdmin ? { alergias_obs: valores.alergias_obs.trim() || null } : {}),
    };

    try {
      const resposta = editando
        ? await api(`/clientes/${cliente.id}`, { method: 'PUT', corpo })
        : await api('/clientes', { method: 'POST', corpo });

      atualizarListas();
      if (editando) {
        reset(valoresIniciais(resposta));
        setSalvo(true);
      } else {
        navigate(`/clientes/${resposta.id}`, { replace: true });
      }
    } catch (erro) {
      setErroApi(erro.message);
      if (erro instanceof ErroApi) {
        for (const d of erro.detalhes ?? []) {
          if (CAMPOS.includes(d.campo)) setError(d.campo, { message: d.mensagem });
        }
      }
    }
  }

  async function mudarStatus() {
    const novo = cliente.status === 'inativa' ? 'ativa' : 'inativa';
    if (novo === 'inativa' && !window.confirm(`Inativar ${cliente.nome}?`)) return;

    setErroApi('');
    setSalvo(false);
    setMudandoStatus(true);
    try {
      await api(`/clientes/${cliente.id}/status`, { method: 'PATCH', corpo: { status: novo } });
      atualizarListas();
    } catch (erro) {
      setErroApi(erro.message);
    } finally {
      setMudandoStatus(false);
    }
  }

  const inativa = cliente?.status === 'inativa';

  return (
    <div className="flex flex-col gap-4">
      <Link to="/clientes" className="flex items-center gap-1.5 text-[13px] font-medium text-plum wide:hidden">
        <ArrowLeft size={16} aria-hidden="true" />
        Clientes
      </Link>

      <form
        onSubmit={handleSubmit(aoEnviar)}
        noValidate
        className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-5 desk:p-6"
      >
        <div className="flex items-center gap-3">
          {editando && <Avatar nome={cliente.nome} inativa={inativa} className="h-12! w-12! text-base!" />}
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-serif text-[28px] font-semibold leading-tight">
              {editando ? cliente.nome : 'Nova cliente'}
            </h2>
            {editando && (
              <p className="text-[13px] text-muted">
                {cliente.telefone ? telefoneBonito(cliente.telefone) : 'Sem celular cadastrado'}
              </p>
            )}
          </div>
          {inativa && <Chip>Inativa</Chip>}
        </div>

        {erroApi && (
          <p role="alert" className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-[13px] text-bad-fg">
            {erroApi}
          </p>
        )}
        {ehAdmin && editando && !cliente.telefone && (
          <AvisoCelular>
            Sem o celular desta cliente, não conseguimos enviar a confirmação e o lembrete por WhatsApp. Quando puder,
            que tal preencher o campo abaixo?
          </AvisoCelular>
        )}
        {salvo && (
          <p role="status" className="rounded-xl bg-ok-bg px-3.5 py-2.5 text-[13px] text-ok-fg">
            Alterações salvas.
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 desk:grid-cols-2">
          <Campo rotulo="Nome" autoComplete="off" erro={errors.nome?.message} {...register('nome')} />
          <Campo
            rotulo="Celular (WhatsApp, opcional)"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            placeholder="(67) 99111-2222"
            erro={errors.telefone?.message}
            {...register('telefone')}
          />
          <Campo
            rotulo="Data de nascimento (opcional)"
            type="date"
            erro={errors.data_nascimento?.message}
            {...register('data_nascimento')}
          />
        </div>

        {ehAdmin && (
          <AreaTexto
            rotulo="Alergias e restrições"
            ajuda="Só a administradora vê e edita este campo."
            erro={errors.alergias_obs?.message}
            {...register('alergias_obs')}
          />
        )}

        <AreaTexto rotulo="Observações" erro={errors.observacoes?.message} {...register('observacoes')} />

        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            className="mt-0.5 h-5 w-5 flex-none accent-plum"
            {...register('consentimento_whatsapp')}
          />
          <span>
            <span className="block font-medium">Aceita receber lembretes pelo WhatsApp</span>
            <span className="text-[13px] text-muted">
              Desmarcado, nenhuma mensagem automática é enviada a esta cliente.
            </span>
          </span>
        </label>

        <div className="flex flex-wrap gap-3">
          <Botao type="submit" carregando={isSubmitting}>
            {editando ? 'Salvar alterações' : 'Cadastrar cliente'}
          </Botao>
          {editando && (
            <Botao type="button" variante="contorno" carregando={mudandoStatus} onClick={mudarStatus}>
              {inativa ? 'Reativar cliente' : 'Inativar cliente'}
            </Botao>
          )}
        </div>
      </form>
    </div>
  );
}

export default function ClienteFormPage() {
  const { id } = useParams();
  const consulta = useQuery({
    queryKey: ['cliente', id],
    queryFn: () => api(`/clientes/${id}`),
    enabled: Boolean(id),
  });

  if (!id) return <Formulario key="nova" cliente={null} />;

  if (consulta.isPending) return <p role="status" className="text-muted">Carregando...</p>;

  if (consulta.isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <p className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-[13px] text-bad-fg">{consulta.error.message}</p>
        <Link to="/clientes" className="text-[13px] font-medium text-plum hover:underline">
          Voltar para a lista
        </Link>
      </div>
    );
  }

  return <Formulario key={id} cliente={consulta.data} />;
}