import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { FiActivity, FiUsers, FiCalendar, FiClock, FiPlayCircle } from 'react-icons/fi';
import dashboardService from '../../services/dashboardService.js';
import { usePolling } from '../../hooks/usePolling.js';
import { useTheme } from '../../context/ThemeContext.jsx';
import { usePreferences } from '../../context/PreferencesContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatRelativeTime } from '../../utils/formatters.js';
import Card from '../../components/ui/Card.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';

const POLL_MS = 20000;

const CHART_COLORS = {
  primary: '#1355d8',
  accent: '#17d9bb',
};

function useChartTheme() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  return {
    grid: isDark ? '#1e293b' : '#e2e8f0',
    text: isDark ? '#94a3b8' : '#64748b',
    tooltipBg: isDark ? '#111b30' : '#ffffff',
    tooltipBorder: isDark ? '#1e293b' : '#e2e8f0',
  };
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const chartTheme = useChartTheme();
  const { notifyLiveMatches } = usePreferences();
  const { showToast } = useToast();

  // Guarda o timestamp mais recente de atividade já visto, para notificar
  // apenas sobre partidas que entraram "em andamento" *depois* da carga
  // inicial (evita notificar sobre coisas que já estavam em andamento
  // quando o admin abriu o Dashboard).
  const lastSeenTimestampRef = useRef(null);

  const fetchDashboard = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      try {
        const result = await dashboardService.get();

        const isFirstLoad = lastSeenTimestampRef.current === null;
        const newest = result.recentActivity[0]?.timestamp || null;

        if (!isFirstLoad && notifyLiveMatches) {
          const newLiveMatches = result.recentActivity.filter(
            (activity) =>
              activity.message.startsWith('Partida em andamento') &&
              new Date(activity.timestamp) > new Date(lastSeenTimestampRef.current)
          );
          newLiveMatches.forEach((activity) => {
            showToast(activity.message, 'info');
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('Portal JES', { body: activity.message });
            }
          });
        }

        if (newest) lastSeenTimestampRef.current = newest;
        setData(result);
        setError(false);
      } catch {
        // Falha silenciosa (polling) não derruba o painel já carregado —
        // só a carga inicial (ou um "tentar novamente" manual) mostra o
        // estado de erro.
        if (!silent) setError(true);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [notifyLiveMatches, showToast]
  );

  useEffect(() => {
    fetchDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  usePolling(() => fetchDashboard({ silent: true }), POLL_MS);

  if (loading) {
    return <Spinner fullScreen label="Carregando painel..." />;
  }

  if (error || !data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <ErrorState message="Não foi possível carregar o painel administrativo." onRetry={() => fetchDashboard()} />
      </div>
    );
  }

  const { counters, countsByModality, matchesByDay, recentActivity } = data;

  const STAT_CARDS = [
    { label: 'Modalidades', value: counters.modalitiesCount, icon: FiActivity },
    { label: 'Equipes', value: counters.teamsCount, icon: FiUsers },
    { label: 'Partidas realizadas', value: counters.matchesFinished, icon: FiCalendar },
    { label: 'Partidas pendentes', value: counters.matchesPending, icon: FiClock },
    { label: 'Jogos em andamento', value: counters.matchesInProgress, icon: FiPlayCircle },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="eyebrow">Painel administrativo</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-800 dark:text-white">
          Dashboard
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        {STAT_CARDS.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-primary-500/10 text-primary-600 dark:text-primary-300">
              <Icon size={16} />
            </div>
            <p className="font-display text-2xl font-bold text-slate-800 dark:text-white">{value}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="flex min-h-[280px] flex-col">
          <h2 className="mb-4 font-display text-sm font-semibold text-slate-700 dark:text-slate-200">
            Jogos por modalidade
          </h2>
          {countsByModality.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={countsByModality}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} vertical={false} />
                <XAxis
                  dataKey="modalityName"
                  tick={{ fill: chartTheme.text, fontSize: 12 }}
                  axisLine={{ stroke: chartTheme.grid }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: chartTheme.text, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={28}
                />
                <Tooltip
                  contentStyle={{
                    background: chartTheme.tooltipBg,
                    border: `1px solid ${chartTheme.tooltipBorder}`,
                    borderRadius: 12,
                    fontSize: 13,
                  }}
                  cursor={{ fill: chartTheme.grid, opacity: 0.4 }}
                />
                <Bar dataKey="matchesCount" name="Jogos" fill={CHART_COLORS.primary} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card className="flex min-h-[280px] flex-col">
          <h2 className="mb-4 font-display text-sm font-semibold text-slate-700 dark:text-slate-200">
            Quantidade de equipes por modalidade
          </h2>
          {countsByModality.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={countsByModality}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} vertical={false} />
                <XAxis
                  dataKey="modalityName"
                  tick={{ fill: chartTheme.text, fontSize: 12 }}
                  axisLine={{ stroke: chartTheme.grid }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: chartTheme.text, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={28}
                />
                <Tooltip
                  contentStyle={{
                    background: chartTheme.tooltipBg,
                    border: `1px solid ${chartTheme.tooltipBorder}`,
                    borderRadius: 12,
                    fontSize: 13,
                  }}
                  cursor={{ fill: chartTheme.grid, opacity: 0.4 }}
                />
                <Bar dataKey="teamsCount" name="Equipes" fill={CHART_COLORS.accent} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      <Card className="flex min-h-[260px] flex-col">
        <h2 className="mb-4 font-display text-sm font-semibold text-slate-700 dark:text-slate-200">
          Partidas realizadas por dia
        </h2>
        {matchesByDay.length === 0 ? (
          <EmptyChart />
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={matchesByDay}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: chartTheme.text, fontSize: 12 }}
                axisLine={{ stroke: chartTheme.grid }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: chartTheme.text, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={28}
              />
              <Tooltip
                contentStyle={{
                  background: chartTheme.tooltipBg,
                  border: `1px solid ${chartTheme.tooltipBorder}`,
                  borderRadius: 12,
                  fontSize: 13,
                }}
              />
              <Line
                type="monotone"
                dataKey="count"
                name="Partidas"
                stroke={CHART_COLORS.primary}
                strokeWidth={2.5}
                dot={{ r: 4, fill: CHART_COLORS.primary }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Card>

      <Card>
        <h2 className="mb-4 font-display text-sm font-semibold text-slate-700 dark:text-slate-200">
          Atividades recentes
        </h2>
        {recentActivity.length === 0 ? (
          <p className="text-sm text-slate-400 dark:text-slate-500">
            Nenhuma atividade registrada ainda.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {recentActivity.map((activity, i) => (
              <li key={i} className="flex items-start justify-between gap-4 text-sm">
                <span className="text-slate-600 dark:text-slate-300">{activity.message}</span>
                <span className="shrink-0 whitespace-nowrap text-xs text-slate-400 dark:text-slate-500">
                  {formatRelativeTime(activity.timestamp)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function EmptyChart() {
  return (
    <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-400 dark:border-slate-700">
      Sem dados suficientes ainda.
    </div>
  );
}
