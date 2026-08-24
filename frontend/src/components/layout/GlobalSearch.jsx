import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiSearch, FiX, FiActivity, FiUsers } from 'react-icons/fi';
import searchService from '../../services/searchService.js';
import { useDebounce } from '../../hooks/useDebounce.js';

const GROUPS = [
  { key: 'modalidades', label: 'Modalidades', icon: FiActivity, to: '/admin/modalidades' },
  { key: 'equipes', label: 'Equipes', icon: FiUsers, to: '/admin/equipes' },
];

/**
 * Busca global do painel administrativo (Sprint 14).
 *
 * Cruza modalidades e equipes por nome (`GET /api/busca`). Ao clicar num
 * resultado, navega para a listagem correspondente — não há deep-link
 * para abrir o modal de edição de um item específico (exigiria mudanças
 * em cada página para ler um parâmetro de URL); ver PROJECT_RULES.md,
 * seção 3.10, para a decisão de escopo completa.
 */
export default function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (debouncedQuery.trim().length < 2) {
      setResults(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    searchService
      .search(debouncedQuery)
      .then((data) => {
        if (!cancelled) setResults(data);
      })
      .catch(() => {
        if (!cancelled) setResults(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  function closeAndReset() {
    setOpen(false);
    setQuery('');
    setResults(null);
  }

  function goTo(to) {
    navigate(to);
    closeAndReset();
  }

  const hasResults = results && GROUPS.some((g) => results[g.key]?.length > 0);
  const showEmpty = results && !hasResults && debouncedQuery.trim().length >= 2;

  return (
    <div ref={containerRef} className="relative">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Busca global"
          title="Buscar modalidades e equipes"
          className="rounded-full p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <FiSearch size={18} />
        </button>
      ) : (
        <div className="relative">
          <FiSearch size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && closeAndReset()}
            placeholder="Buscar..."
            className="h-9 w-40 rounded-full border border-slate-200 bg-white pl-8 pr-8 text-sm text-slate-800 outline-none transition focus:w-56 focus:border-primary-400 dark:border-slate-700 dark:bg-surface-dark-elevated dark:text-slate-100 sm:w-52 sm:focus:w-72"
          />
          <button
            type="button"
            onClick={closeAndReset}
            aria-label="Fechar busca"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <FiX size={14} />
          </button>

          {(loading || results) && (
            <div className="absolute right-0 top-11 z-50 w-72 rounded-2xl border border-slate-200 bg-white p-2 shadow-soft dark:border-slate-700 dark:bg-surface-dark-elevated sm:w-80">
              {loading && !results && (
                <p className="px-3 py-4 text-center text-sm text-slate-400">Buscando...</p>
              )}

              {showEmpty && (
                <p className="px-3 py-4 text-center text-sm text-slate-400">
                  Nada encontrado para "{debouncedQuery}".
                </p>
              )}

              {hasResults &&
                GROUPS.map((group) => {
                  const items = results[group.key] || [];
                  if (items.length === 0) return null;
                  const Icon = group.icon;
                  return (
                    <div key={group.key} className="mb-1 last:mb-0">
                      <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                        {group.label}
                      </p>
                      {items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => goTo(group.to)}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Icon size={14} className="shrink-0 text-slate-400" />
                          <span className="flex-1 truncate">{item.name}</span>
                          {item.modalityName && (
                            <span className="shrink-0 text-xs text-slate-400">{item.modalityName}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
