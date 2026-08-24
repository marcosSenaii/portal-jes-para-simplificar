import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Spinner from '../components/ui/Spinner.jsx';

/**
 * Protege rotas que exigem autenticação (e, opcionalmente, um perfil específico).
 *
 * @param {'admin'} [requiredRole] - se informado, exige esse perfil exato.
 *   Como o Administrador acumula as permissões do Usuário, `requiredRole="admin"`
 *   é o caso de uso real (áreas administrativas); rotas apenas autenticadas
 *   (sem exigir perfil específico) não precisam passar essa prop.
 */
export default function ProtectedRoute({ requiredRole }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();

  const deniedByRole = isAuthenticated && requiredRole === 'admin' && !isAdmin;

  useEffect(() => {
    if (deniedByRole) {
      showToast('Acesso restrito a administradores.', 'error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deniedByRole]);

  if (loading) {
    return <Spinner fullScreen label="Verificando sessão..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (deniedByRole) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
