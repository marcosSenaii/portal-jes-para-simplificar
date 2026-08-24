import { Link, useNavigate } from 'react-router-dom';
import { FiSun, FiMoon, FiMenu, FiUser, FiLogOut, FiGrid } from 'react-icons/fi';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Logo from '../ui/Logo.jsx';
import Button from '../ui/Button.jsx';
import GlobalSearch from './GlobalSearch.jsx';

/**
 * Navbar do Portal JES.
 * `onMenuClick` é usado apenas nas telas administrativas (com Sidebar),
 * para abrir/fechar o menu lateral em telas pequenas.
 */
export default function Navbar({ onMenuClick, showMenuButton = false }) {
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    showToast('Sessão encerrada.', 'info');
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur dark:border-slate-800 dark:bg-surface-dark/80">
      <div className="flex items-center gap-3">
        {showMenuButton && (
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Abrir menu"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 md:hidden"
          >
            <FiMenu size={20} />
          </button>
        )}

        <Link to="/" className="flex items-center gap-2">
          <Logo size={30} />
          <span className="font-display text-base font-bold tracking-tight text-slate-800 dark:text-white">
            Portal <span className="text-accent-500 dark:text-accent-300">JES</span>
          </span>
        </Link>
      </div>

      <div className="flex items-center gap-2">
        {isAdmin && <GlobalSearch />}

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Alternar tema claro/escuro"
          className="rounded-full p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {theme === 'dark' ? <FiSun size={18} /> : <FiMoon size={18} />}
        </button>

        {isAuthenticated ? (
          <div className="flex items-center gap-1.5">
            {isAdmin && (
              <Link
                to="/admin"
                className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 sm:flex"
              >
                <FiGrid size={15} />
                Painel
              </Link>
            )}

            <div className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-1.5 dark:border-slate-700">
              <Link
                to={isAdmin ? '/admin/perfil' : '#'}
                className="flex items-center gap-2"
                aria-label="Meu perfil"
              >
                <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-primary-500/10 text-primary-600 dark:text-primary-300">
                  {user?.avatar ? (
                    <img src={user.avatar} alt={user.name} className="h-full w-full object-cover" />
                  ) : (
                    <FiUser size={14} />
                  )}
                </span>
                <span className="hidden text-sm font-medium text-slate-700 dark:text-slate-200 sm:inline">
                  {user?.name?.split(' ')[0] || 'Usuário'}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sair"
                title="Sair"
                className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-slate-800"
              >
                <FiLogOut size={14} />
              </button>
            </div>
          </div>
        ) : (
          <Link to="/login">
            <Button size="sm">Entrar</Button>
          </Link>
        )}
      </div>
    </header>
  );
}
