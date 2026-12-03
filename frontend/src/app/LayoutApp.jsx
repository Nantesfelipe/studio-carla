import { NavLink, Outlet } from 'react-router-dom';
import { Ban, CalendarDays, House, LogOut, SlidersHorizontal, Sparkles, Users } from 'lucide-react';
import { useAuth } from './auth-context.js';

const MENU = [
  { para: '/inicio', rotulo: 'Início', curto: 'Início', icone: House, celular: true },
  { para: '/agenda', rotulo: 'Agenda', curto: 'Agenda', icone: CalendarDays, celular: true },
  { para: '/clientes', rotulo: 'Clientes', curto: 'Clientes', icone: Users, celular: true },
  { para: '/servicos', rotulo: 'Serviços e preços', curto: 'Serviços', icone: Sparkles, celular: true },
  { para: '/bloqueios', rotulo: 'Bloqueios', curto: 'Bloqueios', icone: Ban, celular: false },
  { para: '/ajustes', rotulo: 'Ajustes e lembretes', curto: 'Ajustes', icone: SlidersHorizontal, celular: true },
];

export default function LayoutApp() {
  const { usuario, sair, ehAdmin } = useAuth();

  return (
    <div className="min-h-dvh desk:flex">
      <aside className="sticky top-0 hidden h-dvh w-58 flex-none flex-col gap-7 border-r border-line bg-white px-4 py-8 desk:flex">
        <div className="px-3 font-script text-4xl leading-none text-plum">Studio Carla</div>
        <nav aria-label="Principal" className="flex flex-col gap-1">
          {MENU.map(({ para, rotulo, icone: Icone }) => (
            <NavLink
              key={para}
              to={para}
              className={({ isActive }) =>
                `flex min-h-10.5 items-center gap-2.5 rounded-[10px] px-3 py-2 font-medium hover:bg-tint ${
                  isActive ? 'bg-chip-bg font-semibold text-plum-dark' : 'text-muted'
                }`
              }
            >
              <Icone size={20} strokeWidth={1.6} aria-hidden="true" />
              {rotulo}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-line p-3">
          <div className="font-semibold">{usuario.nome}</div>
          <div className="text-[13px] text-muted">{ehAdmin ? 'Administradora' : 'Atendente'}</div>
          <button
            type="button"
            onClick={sair}
            className="mt-2 text-[13px] font-medium text-plum hover:underline"
          >
            Sair
          </button>
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between px-5 pt-6 desk:hidden">
          <div className="font-script text-3xl leading-none text-plum">Studio Carla</div>
          <button
            type="button"
            onClick={sair}
            aria-label="Sair"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-muted"
          >
            <LogOut size={18} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </header>

        <main className="flex-1 px-5 pb-28 pt-4 desk:px-12 desk:py-10">
          <Outlet />
        </main>
      </div>

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 flex h-18 border-t border-line bg-white desk:hidden"
      >
        {MENU.filter((item) => item.celular).map(({ para, curto, icone: Icone }) => (
          <NavLink
            key={para}
            to={para}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center justify-center gap-1 text-xs ${
                isActive ? 'font-semibold text-plum' : 'font-medium text-muted'
              }`
            }
          >
            <Icone size={22} strokeWidth={1.6} aria-hidden="true" />
            <span>{curto}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}