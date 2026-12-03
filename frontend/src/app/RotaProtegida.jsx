import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './auth-context.js';

export default function RotaProtegida() {
  const { usuario, carregando } = useAuth();
  const local = useLocation();

  if (carregando) {
    return (
      <div role="status" className="flex min-h-dvh items-center justify-center text-muted">
        Carregando...
      </div>
    );
  }
  if (!usuario) return <Navigate to="/login" replace state={{ de: local }} />;
  return <Outlet />;
}