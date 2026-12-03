import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../app/auth-context.js';
import Campo from '../../components/Campo.jsx';
import Botao from '../../components/Botao.jsx';

const esquema = z.object({
  email: z.email('Informe um e-mail válido'),
  senha: z.string().min(1, 'Informe a senha'),
});

export default function LoginPage() {
  const { usuario, entrar } = useAuth();
  const local = useLocation();
  const [erroApi, setErroApi] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(esquema) });

  if (usuario) return <Navigate to={local.state?.de?.pathname ?? '/'} replace />;

  async function aoEnviar(dados) {
    setErroApi('');
    try {
      await entrar(dados.email, dados.senha);
    } catch (erro) {
      setErroApi(erro.message);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-9 bg-plum px-6 py-10 text-[#FAF0F1]">
      <div className="text-center">
        <h1 className="font-script text-6xl leading-tight">Studio Carla Oliveira</h1>
        <div className="mx-auto my-5 h-px w-36 bg-rose" />
        <p className="mx-auto max-w-72 font-serif text-lg italic leading-snug text-[#F0E2E5]">
          Você merece o mesmo cuidado e atenção que oferece aos outros
        </p>
      </div>

      <form
        onSubmit={handleSubmit(aoEnviar)}
        noValidate
        className="flex w-full max-w-sm flex-col gap-4 rounded-[20px] bg-bg p-6 text-ink"
      >
        <h2 className="font-serif text-3xl font-semibold">Entrar</h2>

        {erroApi && (
          <p role="alert" className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-[13px] text-bad-fg">
            {erroApi}
          </p>
        )}

        <Campo
          rotulo="E-mail"
          type="email"
          autoComplete="username"
          placeholder="voce@studio.com"
          erro={errors.email?.message}
          {...register('email')}
        />
        <Campo
          rotulo="Senha"
          type="password"
          autoComplete="current-password"
          placeholder="Sua senha"
          erro={errors.senha?.message}
          {...register('senha')}
        />

        <Botao type="submit" carregando={isSubmitting} className="mt-1">
          Entrar
        </Botao>
      </form>

      <p className="text-[13px] text-[#F0E2E5]">Acesso restrito à equipe do estúdio</p>
    </main>
  );
}