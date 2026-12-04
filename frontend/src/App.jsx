import { Navigate, Route, Routes } from 'react-router-dom';
import RotaProtegida from './app/RotaProtegida.jsx';
import LayoutApp from './app/LayoutApp.jsx';
import LoginPage from './features/auth/LoginPage.jsx';
import InicioPage from './features/resumo/InicioPage.jsx';
import ClientesPage, { ClienteVazio } from './features/clientes/ClientesPage.jsx';
import ClienteFormPage from './features/clientes/ClienteFormPage.jsx';
import ServicosPage from './features/servicos/ServicosPage.jsx';
import AgendaPage from './features/agenda/AgendaPage.jsx';
import NovoAgendamentoPage from './features/agenda/NovoAgendamentoPage.jsx';
import RemarcarPage from './features/agenda/RemarcarPage.jsx';
import EmBreve from './components/EmBreve.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RotaProtegida />}>
        <Route element={<LayoutApp />}>
          <Route index element={<Navigate to="/inicio" replace />} />
          <Route path="/inicio" element={<InicioPage />} />
          <Route path="/agenda" element={<AgendaPage />} />
          <Route path="/agenda/novo" element={<NovoAgendamentoPage />} />
          <Route path="/agenda/:id/remarcar" element={<RemarcarPage />} />
          <Route path="/clientes" element={<ClientesPage />}>
            <Route index element={<ClienteVazio />} />
            <Route path="nova" element={<ClienteFormPage />} />
            <Route path=":id" element={<ClienteFormPage />} />
          </Route>
          <Route path="/servicos" element={<ServicosPage />} />
          <Route path="/bloqueios" element={<EmBreve titulo="Bloqueios" sessao="S8" />} />
          <Route path="/ajustes" element={<EmBreve titulo="Ajustes e lembretes" sessao="S7" />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}