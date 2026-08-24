const VARIANTS = {
  live: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  scheduled: 'bg-primary-500/10 text-primary-600 dark:text-primary-300',
  finished: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
  success: 'bg-accent-400/10 text-accent-600 dark:text-accent-300',
  warning: 'bg-gold-400/10 text-gold-500 dark:text-gold-400',
  neutral: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
};

/**
 * Selo de status. Uso típico: status de partida (ao vivo/agendado/finalizado),
 * naipe, fase do campeonato, etc.
 */
export default function Badge({ variant = 'neutral', children, className = '', pulse = false }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${VARIANTS[variant]} ${className}`}
    >
      {pulse && <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse-live" />}
      {children}
    </span>
  );
}
