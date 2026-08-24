import { FiSun, FiMoon, FiSidebar, FiBell } from 'react-icons/fi';
import { useTheme } from '../../context/ThemeContext.jsx';
import { usePreferences } from '../../context/PreferencesContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Card from '../../components/ui/Card.jsx';

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
        checked ? 'bg-primary-500' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

function SettingRow({ icon: Icon, title, description, children }) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-500/10 text-primary-600 dark:text-primary-300">
          <Icon size={16} />
        </span>
        <div>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{title}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

/**
 * Configurações do administrador (Sprint 13).
 *
 * Tema, menu compacto e notificações de partidas ao vivo — todas
 * preferências client-side (`ThemeContext`/`PreferencesContext`, ambas
 * persistidas em `localStorage`). Ver PROJECT_RULES.md, seção 3.9, para a
 * decisão de arquitetura por trás disso.
 */
export default function Configuracoes() {
  const { theme, toggleTheme } = useTheme();
  const { compactSidebar, toggleCompactSidebar, notifyLiveMatches, toggleNotifyLiveMatches } = usePreferences();
  const { showToast } = useToast();

  async function handleToggleNotify() {
    const turningOn = !notifyLiveMatches;

    if (turningOn && 'Notification' in window && Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        showToast(
          'Notificações do navegador bloqueadas — você ainda receberá um aviso dentro do sistema.',
          'info'
        );
      }
    }

    toggleNotifyLiveMatches();
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="eyebrow">Painel administrativo</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-800 dark:text-white">
          Configurações
        </h1>
      </div>

      <Card>
        <h2 className="mb-1 font-display text-base font-semibold text-slate-800 dark:text-white">
          Aparência
        </h2>
        <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
          Preferências salvas neste navegador.
        </p>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          <SettingRow
            icon={theme === 'dark' ? FiMoon : FiSun}
            title="Tema"
            description={theme === 'dark' ? 'Tema escuro ativado.' : 'Tema claro ativado.'}
          >
            <Toggle checked={theme === 'dark'} onChange={toggleTheme} label="Alternar tema claro/escuro" />
          </SettingRow>

          <SettingRow
            icon={FiSidebar}
            title="Menu lateral compacto"
            description="Exibe apenas os ícones do menu administrativo, economizando espaço."
          >
            <Toggle checked={compactSidebar} onChange={toggleCompactSidebar} label="Alternar menu compacto" />
          </SettingRow>
        </div>
      </Card>

      <Card>
        <h2 className="mb-1 font-display text-base font-semibold text-slate-800 dark:text-white">
          Notificações
        </h2>
        <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
          Avisos sobre o andamento do campeonato.
        </p>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          <SettingRow
            icon={FiBell}
            title="Partidas ao vivo"
            description="Avisar quando uma partida entrar em andamento (verificado a cada atualização do Dashboard)."
          >
            <Toggle checked={notifyLiveMatches} onChange={handleToggleNotify} label="Alternar notificação de partidas ao vivo" />
          </SettingRow>
        </div>
      </Card>
    </div>
  );
}
