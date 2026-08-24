import { NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiHome,
  FiActivity,
  FiUsers,
  FiCalendar,
  FiShuffle,
  FiBarChart2,
  FiGitBranch,
  FiAward,
  FiUser,
  FiSettings,
  FiX,
} from 'react-icons/fi';
import { usePreferences } from '../../context/PreferencesContext.jsx';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/admin', icon: FiHome, end: true },
  { label: 'Modalidades', to: '/admin/modalidades', icon: FiActivity },
  { label: 'Equipes', to: '/admin/equipes', icon: FiUsers },
  { label: 'Jogos', to: '/admin/jogos', icon: FiCalendar },
  { label: 'Organizar', to: '/admin/organizar', icon: FiShuffle },
  { label: 'Classificação', to: '/admin/classificacao', icon: FiBarChart2 },
  { label: 'Chaveamento', to: '/admin/chaveamento', icon: FiGitBranch },
  { label: 'MVPs', to: '/admin/mvps', icon: FiAward },
];

// Itens de conta, separados visualmente dos itens de gestão do campeonato.
const ACCOUNT_ITEMS = [
  { label: 'Meu Perfil', to: '/admin/perfil', icon: FiUser },
  { label: 'Configurações', to: '/admin/configuracoes', icon: FiSettings },
];

function NavItems({ items, onNavigate, compact }) {
  return (
    <nav className="flex flex-col gap-1">
      {items.map(({ label, to, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          title={compact ? label : undefined}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
              compact ? 'justify-center' : ''
            } ${
              isActive
                ? 'bg-primary-500/10 text-primary-600 dark:text-primary-300'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`
          }
        >
          <Icon size={18} className="shrink-0" />
          {!compact && label}
        </NavLink>
      ))}
    </nav>
  );
}

/**
 * Sidebar do painel administrativo.
 * Em telas médias/grandes fica fixa (com suporte a modo compacto, só
 * ícones — Sprint 13, preferência do administrador); em telas pequenas
 * vira um drawer animado, controlado por `open`/`onClose` (acionado pelo
 * botão de menu na Navbar). O drawer mobile sempre mostra os rótulos, já
 * que o modo compacto só faz sentido para economizar espaço horizontal
 * fixo no desktop.
 */
export default function Sidebar({ open = false, onClose }) {
  const { compactSidebar } = usePreferences();

  return (
    <>
      {/* Versão fixa (desktop) */}
      <aside
        className={`hidden shrink-0 border-r border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-surface-dark md:flex md:flex-col md:gap-6 transition-[width] duration-200 ${
          compactSidebar ? 'w-[68px]' : 'w-60'
        }`}
      >
        <NavItems items={NAV_ITEMS} compact={compactSidebar} />
        <div className="mt-auto flex flex-col gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          <NavItems items={ACCOUNT_ITEMS} compact={compactSidebar} />
        </div>
      </aside>

      {/* Versão drawer (mobile) */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 z-40 bg-ink-950/50 md:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'tween', duration: 0.25 }}
              className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col gap-6 bg-white p-4 shadow-soft dark:bg-surface-dark md:hidden"
            >
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <span className="font-display text-sm font-semibold text-slate-500 dark:text-slate-400">
                    Menu
                  </span>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Fechar menu"
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <FiX size={18} />
                  </button>
                </div>
                <NavItems items={NAV_ITEMS} onNavigate={onClose} />
              </div>
              <div className="mt-auto flex flex-col gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <NavItems items={ACCOUNT_ITEMS} onNavigate={onClose} />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
