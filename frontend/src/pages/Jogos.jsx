import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiCalendar, FiMapPin, FiClock, FiRadio } from 'react-icons/fi';
import matchService from '../services/matchService.js';
import modalityService from '../services/modalityService.js';
import Select from '../components/ui/Select.jsx';
import Card from '../components/ui/Card.jsx';
import Badge from '../components/ui/Badge.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { usePolling } from '../hooks/usePolling.js';
import { STATUS_OPTIONS, STATUS_LABEL, STATUS_BADGE_VARIANT } from '../utils/constants.js';

const LIVE_POLL_MS = 8000; // atualização rápida quando há jogo(s) em andamento
const IDLE_POLL_MS = 30000; // atualização discreta quando não há jogo ao vivo

function formatDate(dateStr) {
  const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
}

function formatTime(timeStr) {
  return timeStr?.slice(0, 5);
}

/**
 * Página pública de Jogos. Acesso de visualização, sem necessidade de login.
 *
 * Placar em tempo real (Sprint 7): a página se atualiza sozinha via polling
 * (sem precisar recarregar) — mais rápido quando há partidas em andamento.
 */
export default function Jogos() {
  const [modalityId, setModalityId] = useState('');
  const [status, setStatus] = useState('');
  const [modalityOptions, setModalityOptions] = useState([]);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ items: [], pagination: { total: 0, totalPages: 1 } });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    modalityService
      .list({ limit: 100, sortBy: 'name', order: 'ASC' })
      .then((data) => setModalityOptions(data.items.map((m) => ({ value: String(m.id), label: m.name }))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setPage(1);
  }, [modalityId, status]);

  const fetchMatches = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      try {
        const data = await matchService.list({
          modalityId: modalityId || undefined,
          status: status || undefined,
          sortBy: 'date',
          order: 'ASC',
          page,
          limit: 8,
        });
        setResult(data);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [modalityId, status, page]
  );

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  const hasLiveMatch = result.items.some((m) => m.status === 'em_andamento');

  // Atualização automática (polling): mais frequente havendo jogo ao vivo.
  usePolling(() => fetchMatches({ silent: true }), hasLiveMatch ? LIVE_POLL_MS : IDLE_POLL_MS);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Portal JES</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-800 dark:text-white md:text-3xl">
            Jogos
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Confrontos, horários e locais das partidas do campeonato.
          </p>
        </div>

        {hasLiveMatch && (
          <span className="mt-1 flex shrink-0 items-center gap-1.5 rounded-full bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
            <FiRadio size={13} className="animate-pulse-live" />
            Ao vivo
          </span>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <Select
            placeholder="Todas as modalidades"
            options={modalityOptions}
            value={modalityId}
            onChange={(e) => setModalityId(e.target.value)}
          />
        </div>
        <div className="sm:w-52">
          <Select
            placeholder="Todos os status"
            options={STATUS_OPTIONS}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : result.items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-200 py-16 text-slate-400 dark:border-slate-800">
          <FiCalendar size={28} />
          <p className="text-sm">Nenhum jogo encontrado.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {result.items.map((match, i) => (
            <motion.div
              key={match.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.04 }}
            >
              <Card className="!p-0 overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs text-slate-500 dark:border-slate-800 dark:bg-surface-dark-elevated dark:text-slate-400">
                  <span className="font-medium">{match.modality?.name}</span>
                  <Badge
                    variant={STATUS_BADGE_VARIANT[match.status]}
                    pulse={match.status === 'em_andamento'}
                  >
                    {STATUS_LABEL[match.status]}
                  </Badge>
                </div>

                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-5 py-4">
                  <p className="truncate text-right font-display text-sm font-semibold text-slate-800 dark:text-white">
                    {match.teamA?.name}
                  </p>

                  <div className="flex items-center gap-2 px-2">
                    {match.status === 'agendado' ? (
                      <span className="text-xs font-semibold uppercase text-slate-400">vs</span>
                    ) : (
                      <motion.span
                        key={`${match.scoreA}-${match.scoreB}`}
                        initial={{ scale: 1.3 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                        className={`font-display text-lg font-bold ${
                          match.status === 'em_andamento'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-primary-600 dark:text-primary-300'
                        }`}
                      >
                        {match.scoreA ?? 0} <span className="text-slate-300 dark:text-slate-600">×</span>{' '}
                        {match.scoreB ?? 0}
                      </motion.span>
                    )}
                  </div>

                  <p className="truncate font-display text-sm font-semibold text-slate-800 dark:text-white">
                    {match.teamB?.name}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 px-5 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <FiMapPin size={12} /> {match.location}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <FiCalendar size={12} /> {formatDate(match.date)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <FiClock size={12} /> {formatTime(match.time)}
                  </span>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <Pagination
        page={result.pagination.page}
        totalPages={result.pagination.totalPages}
        total={result.pagination.total}
        onPageChange={setPage}
      />
    </div>
  );
}
