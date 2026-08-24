import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const STORAGE_KEY = 'jes:preferences';

const DEFAULT_PREFERENCES = {
  // Menu lateral compacto (só ícones) no painel administrativo.
  compactSidebar: false,
  // Notificar (toast + notificação do navegador, se permitida) quando uma
  // partida entrar em "em andamento", detectado a partir do feed de
  // atividades recentes do Dashboard (que já é atualizado por polling).
  notifyLiveMatches: false,
};

function loadPreferences() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return { ...DEFAULT_PREFERENCES, ...(stored || {}) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

const PreferencesContext = createContext(null);

/**
 * Provedor de preferências do administrador (Sprint 13).
 *
 * Decisão de arquitetura: assim como o tema (`ThemeContext`, Sprint 1),
 * preferências de UI são armazenadas em `localStorage` — não há modelo de
 * dados dedicado no backend para isso (ver PROJECT_RULES.md, seção 3.9),
 * evitando uma tabela nova só para toggles de interface, específicos do
 * navegador/dispositivo em uso, sem informação sensível ou compartilhável.
 */
export function PreferencesProvider({ children }) {
  const [preferences, setPreferences] = useState(loadPreferences);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  }, [preferences]);

  const setPreference = useCallback((key, value) => {
    setPreferences((current) => ({ ...current, [key]: value }));
  }, []);

  const toggleCompactSidebar = useCallback(() => {
    setPreferences((current) => ({ ...current, compactSidebar: !current.compactSidebar }));
  }, []);

  const toggleNotifyLiveMatches = useCallback(() => {
    setPreferences((current) => ({ ...current, notifyLiveMatches: !current.notifyLiveMatches }));
  }, []);

  return (
    <PreferencesContext.Provider
      value={{ ...preferences, setPreference, toggleCompactSidebar, toggleNotifyLiveMatches }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error('usePreferences deve ser usado dentro de um PreferencesProvider.');
  return context;
}
