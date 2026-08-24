import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiChevronRight, FiAward, FiGitBranch } from 'react-icons/fi';
import modalityService from '../services/modalityService.js';
import bracketService from '../services/bracketService.js';
import { usePolling } from '../hooks/usePolling.js';
import Select from '../components/ui/Select.jsx';
import Spinner from '../components/ui/Spinner.jsx';

const POLL_MS = 15000;

const PHASE_LABELS = {
  oitavas: 'Oitavas de Final',
  quartas: 'Quartas de Final',
  semifinal: 'Semifinal',
  final: 'Final',
};
const PHASE_ORDER = ['oitavas', 'quartas', 'semifinal', 'final'];

function TeamRow({ team, score, isWinner, decided }) {
  return (
    <div
      className={`flex items-center justify-between gap-2 px-3 py-1.5 text-sm ${
        decided && !isWinner ? 'opacity-45' : ''
      }`}
    >
      <span
        className={`truncate ${
          isWinner
            ? 'font-display font-semibold text-slate-800 dark:text-white'
            : 'text-slate-600 dark:text-slate-300'
        }`}
      >
        {team?.name || 'A definir'}
      </span>
      {score !== null && score !== undefined && (
        <span
          className={`font-display text-sm font-bold ${
            isWinner ? 'text-primary-600 dark:text-primary-300' : 'text-slate-400'
          }`}
        >
          {score}
        </span>
      )}
    </div>
  );
}

function MatchCard({ match }) {
  const decided = Boolean(match.winnerTeamId);
  return (
    <div className="w-56 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-soft dark:divide-slate-800 dark:border-slate-800 dark:bg-surface-dark-elevated">
      <TeamRow
        team={match.teamA}
        score={match.scoreA}
        isWinner={match.winnerTeamId === match.teamA?.id}
        decided={decided}
      />
      <TeamRow
        team={match.teamB}
        score={match.scoreB}
        isWinner={match.winnerTeamId === match.teamB?.id}
        decided={decided}
      />
    </div>
  );
}

function EmptySlot() {
  return (
    <div className="flex w-56 items-center justify-center rounded-xl border border-dashed border-slate-200 py-4 text-xs text-slate-400 dark:border-slate-700">
      Aguardando definição
    </div>
  );
}

/**
 * Chaveamento das fases eliminatórias — derivado dos jogos (nunca persistido
 * separadamente). O avanço de vencedores é automático no backend (Sprint 9);
 * aqui apenas visualizamos o resultado, com atualização automática via polling.
 */
export default function Chaveamento() {
  const [modalityOptions, setModalityOptions] = useState([]);
  const [modalityId, setModalityId] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    modalityService
      .list({ limit: 100, sortBy: 'name', order: 'ASC' })
      .then((options) => {
        const opts = options.items.map((m) => ({ value: String(m.id), label: m.name }));
        setModalityOptions(opts);
        if (opts.length > 0) setModalityId(opts[0].value);
      })
      .catch(() => {});
  }, []);

  const fetchBracket = useCallback(
    async ({ silent = false } = {}) => {
      if (!modalityId) return;
      if (!silent) setLoading(true);
      try {
        const result = await bracketService.get(modalityId);
        setData(result);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [modalityId]
  );

  useEffect(() => {
    fetchBracket();
  }, [fetchBracket]);

  usePolling(() => fetchBracket({ silent: true }), POLL_MS, Boolean(modalityId));

  const activePhases = data ? PHASE_ORDER.filter((phase) => data.phases[phase]?.length > 0) : [];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div>
        <p className="eyebrow">Portal JES</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-800 dark:text-white md:text-3xl">
          Chaveamento
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Fases eliminatórias — o vencedor de cada confronto avança automaticamente.
        </p>
      </div>

      <div className="sm:w-72">
        <Select
          placeholder="Selecione a modalidade"
          options={modalityOptions}
          value={modalityId}
          onChange={(e) => setModalityId(e.target.value)}
        />
      </div>

      {!modalityId ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-200 py-16 text-slate-400 dark:border-slate-800">
          <FiGitBranch size={28} />
          <p className="text-sm">Selecione uma modalidade para ver o chaveamento.</p>
        </div>
      ) : loading || !data ? (
        <Spinner fullScreen label="Montando o chaveamento..." />
      ) : activePhases.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-200 py-16 text-slate-400 dark:border-slate-800">
          <FiGitBranch size={28} />
          <p className="text-sm">
            Nenhuma fase eliminatória gerada ainda para esta modalidade.
          </p>
        </div>
      ) : (
        <>
          {data.champion && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-center gap-2 rounded-2xl border border-gold-400/40 bg-gold-400/10 px-4 py-3 text-center"
            >
              <FiAward className="text-gold-500 dark:text-gold-400" size={20} />
              <span className="font-display text-sm font-bold text-slate-800 dark:text-white">
                Campeão: {data.champion.name}
              </span>
            </motion.div>
          )}

          <div className="overflow-x-auto pb-4">
            <div className="flex min-w-max items-stretch gap-3">
              {activePhases.map((phase, phaseIndex) => (
                <div key={phase} className="flex items-stretch gap-3">
                  <div className="flex flex-col gap-6">
                    <h2 className="text-center font-display text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {PHASE_LABELS[phase]}
                    </h2>
                    <div
                      className="flex flex-1 flex-col justify-around gap-4"
                      style={{ minHeight: `${Math.pow(2, phaseIndex) * 88}px` }}
                    >
                      {data.phases[phase].map((match, i) => (
                        <motion.div
                          key={match.id}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.3, delay: i * 0.05 }}
                        >
                          <MatchCard match={match} />
                        </motion.div>
                      ))}
                      {/* Placeholder para o próximo confronto ainda não definido nesta fase */}
                      {phaseIndex > 0 &&
                        data.phases[phase].length < data.phases[activePhases[phaseIndex - 1]].length / 2 &&
                        Array.from({
                          length:
                            Math.ceil(data.phases[activePhases[phaseIndex - 1]].length / 2) -
                            data.phases[phase].length,
                        }).map((_, i) => <EmptySlot key={`empty-${i}`} />)}
                    </div>
                  </div>

                  {phaseIndex < activePhases.length - 1 && (
                    <div className="flex items-center text-slate-300 dark:text-slate-700">
                      <FiChevronRight size={18} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
