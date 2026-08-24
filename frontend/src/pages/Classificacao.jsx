import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiBarChart2 } from 'react-icons/fi';
import modalityService from '../services/modalityService.js';
import standingsService from '../services/standingsService.js';
import { usePolling } from '../hooks/usePolling.js';
import Select from '../components/ui/Select.jsx';
import Spinner from '../components/ui/Spinner.jsx';

const POLL_MS = 15000;

const COLUMNS = [
  { key: 'played', label: 'PJ', title: 'Partidas Jogadas' },
  { key: 'wins', label: 'V', title: 'Vitórias' },
  { key: 'draws', label: 'E', title: 'Empates' },
  { key: 'losses', label: 'D', title: 'Derrotas' },
  { key: 'goalsFor', label: 'GP', title: 'Gols Pró' },
  { key: 'goalsAgainst', label: 'GC', title: 'Gols Contra' },
  { key: 'goalDifference', label: 'SG', title: 'Saldo de Gols' },
];

function positionAccent(position) {
  if (position === 1) return 'border-l-gold-400';
  if (position <= 3) return 'border-l-accent-400';
  return 'border-l-transparent';
}

/**
 * Tabela de Classificação — calculada automaticamente pelo backend a partir
 * dos jogos finalizados da fase de grupos. Atualiza sozinha via polling
 * sempre que um placar é lançado (Sprint 7/8), sem precisar recarregar.
 */
export default function Classificacao() {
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

  const fetchStandings = useCallback(
    async ({ silent = false } = {}) => {
      if (!modalityId) return;
      if (!silent) setLoading(true);
      try {
        const result = await standingsService.get(modalityId);
        setData(result);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [modalityId]
  );

  useEffect(() => {
    fetchStandings();
  }, [fetchStandings]);

  usePolling(() => fetchStandings({ silent: true }), POLL_MS, Boolean(modalityId));

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div>
        <p className="eyebrow">Portal JES</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-800 dark:text-white md:text-3xl">
          Classificação
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Calculada automaticamente a partir dos jogos da fase de grupos já finalizados.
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
          <FiBarChart2 size={28} />
          <p className="text-sm">Selecione uma modalidade para ver a classificação.</p>
        </div>
      ) : loading || !data ? (
        <Spinner fullScreen label="Calculando classificação..." />
      ) : data.standings.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-200 py-16 text-slate-400 dark:border-slate-800">
          <FiBarChart2 size={28} />
          <p className="text-sm">Esta modalidade ainda não possui equipes cadastradas.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-slate-50 dark:bg-surface-dark-elevated">
              <tr>
                <th className="w-10 px-3 py-3 font-display text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  #
                </th>
                <th className="px-3 py-3 font-display text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Equipe
                </th>
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    title={col.title}
                    className="w-12 px-2 py-3 text-center font-display text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                  >
                    {col.label}
                  </th>
                ))}
                <th className="w-14 px-3 py-3 text-center font-display text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Pts
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.standings.map((row, i) => (
                <motion.tr
                  key={row.teamId}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: i * 0.03 }}
                  className={`border-l-4 transition hover:bg-slate-50 dark:hover:bg-slate-800/50 ${positionAccent(row.position)}`}
                >
                  <td className="px-3 py-2.5 font-display font-semibold text-slate-500 dark:text-slate-400">
                    {row.position}
                  </td>
                  <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-white">{row.teamName}</td>
                  {COLUMNS.map((col) => (
                    <td key={col.key} className="px-2 py-2.5 text-center text-slate-600 dark:text-slate-300">
                      {row[col.key]}
                    </td>
                  ))}
                  <td className="px-3 py-2.5 text-center font-display font-bold text-primary-600 dark:text-primary-300">
                    {row.points}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
