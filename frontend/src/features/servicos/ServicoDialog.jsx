import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { api, ErroApi } from '../../lib/api.js';
import AreaTexto from '../../components/AreaTexto.jsx';
import Botao from '../../components/Botao.jsx';
import Campo from '../../components/Campo.jsx';
import Modal from '../../components/Modal.jsx';
import { duracaoParaTexto, lerPrecoEDuracao, precoParaTexto } from './valores.js';

const esquema = z
  .object({
    nome: z.string().trim().min(1, 'Informe o nome').max(120, 'Máximo de 120 caracteres'),
    categoria_id: z.string().min(1, 'Escolha a categoria'),
    descricao: z.string().max(300, 'Máximo de 300 caracteres'),
    preco: z.string(),
    duracao_min: z.string(),
    eh_adicional: z.boolean(),
    ordem: z.string().regex(/^\d{1,4}$/, 'Use um número inteiro'),
  })
  .superRefine((v, ctx) => {
    const r = lerPrecoEDuracao(v.preco, v.duracao_min);
    if (r.erro) ctx.addIssue({ code: 'custom', path: [r.campo], message: r.erro });
  });

const CAMPOS = Object.keys(esquema.def.shape ?? {});

function Formulario({ servico, categorias, aoFechar }) {
  const editando = Boolean(servico);
  const queryClient = useQueryClient();
  const idCategoria = useId();
  const [erroApi, setErroApi] = useState('');
  const [mudandoStatus, setMudandoStatus] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(esquema),
    defaultValues: {
      nome: servico?.nome ?? '',
      categoria_id: servico ? String(servico.categoria_id) : '',
      descricao: servico?.descricao ?? '',
      preco: precoParaTexto(servico?.preco),
      duracao_min: duracaoParaTexto(servico?.duracao_min),
      eh_adicional: servico?.eh_adicional ?? false,
      ordem: String(servico?.ordem ?? 0),
    },
  });

  const atualizar = () => queryClient.invalidateQueries({ queryKey: ['servicos'] });

  async function aoEnviar(v) {
    setErroApi('');
    const { preco, duracao_min } = lerPrecoEDuracao(v.preco, v.duracao_min);
    const corpo = {
      categoria_id: Number(v.categoria_id),
      nome: v.nome.trim(),
      descricao: v.descricao.trim() || null,
      preco,
      duracao_min,
      eh_adicional: v.eh_adicional,
      ordem: Number(v.ordem),
    };
    try {
      if (editando) await api(`/servicos/${servico.id}`, { method: 'PUT', corpo });
      else await api('/servicos', { method: 'POST', corpo });
      await atualizar();
      aoFechar();
    } catch (erro) {
      setErroApi(erro.message);
      if (erro instanceof ErroApi) {
        for (const d of erro.detalhes ?? []) {
          if (CAMPOS.includes(d.campo)) setError(d.campo, { message: d.mensagem });
        }
      }
    }
  }

  async function mudarAtivo() {
    const novo = !servico.ativo;
    if (!novo && !window.confirm(`Inativar "${servico.nome}"? Ele deixa de aparecer na agenda.`)) return;
    setErroApi('');
    setMudandoStatus(true);
    try {
      await api(`/servicos/${servico.id}/ativo`, { method: 'PATCH', corpo: { ativo: novo } });
      await atualizar();
      aoFechar();
    } catch (erro) {
      setErroApi(erro.message);
    } finally {
      setMudandoStatus(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(aoEnviar)} noValidate className="flex flex-col gap-4">
      {erroApi && (
        <p role="alert" className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-[13px] text-bad-fg">
          {erroApi}
        </p>
      )}

      <Campo rotulo="Nome do serviço" autoComplete="off" erro={errors.nome?.message} {...register('nome')} />

      <div className="flex flex-col gap-1.5">
        <label htmlFor={idCategoria} className="text-[13px] font-medium">
          Categoria
        </label>
        <select
          id={idCategoria}
          aria-invalid={errors.categoria_id ? 'true' : undefined}
          className="h-12 w-full min-w-0 rounded-xl border border-field bg-white px-3.5 text-ink"
          {...register('categoria_id')}
        >
          <option value="">Escolha...</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
        {errors.categoria_id && <p className="text-[13px] text-bad-fg">{errors.categoria_id.message}</p>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Campo
          rotulo="Preço (R$)"
          inputMode="decimal"
          placeholder="0,00"
          autoComplete="off"
          erro={errors.preco?.message}
          {...register('preco')}
        />
        <Campo
          rotulo="Duração (min)"
          inputMode="numeric"
          placeholder="0"
          autoComplete="off"
          erro={errors.duracao_min?.message}
          {...register('duracao_min')}
        />
      </div>

      <AreaTexto rotulo="Descrição (opcional)" erro={errors.descricao?.message} {...register('descricao')} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Campo
          rotulo="Ordem na lista"
          inputMode="numeric"
          autoComplete="off"
          erro={errors.ordem?.message}
          {...register('ordem')}
        />
        <label className="flex items-center gap-3 sm:mt-6">
          <input type="checkbox" className="h-5 w-5 accent-plum" {...register('eh_adicional')} />
          <span className="font-medium">É um adicional</span>
        </label>
      </div>

      <div className="flex flex-wrap gap-3 pt-1">
        <Botao type="submit" carregando={isSubmitting}>
          {editando ? 'Salvar' : 'Criar serviço'}
        </Botao>
        {editando && (
          <Botao type="button" variante="contorno" carregando={mudandoStatus} onClick={mudarAtivo}>
            {servico.ativo ? 'Inativar' : 'Reativar'}
          </Botao>
        )}
      </div>
    </form>
  );
}

export default function ServicoDialog({ aberto, servico, categorias, aoFechar }) {
  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo={servico ? 'Detalhes do serviço' : 'Novo serviço'}>
      <Formulario servico={servico} categorias={categorias} aoFechar={aoFechar} />
    </Modal>
  );
}
