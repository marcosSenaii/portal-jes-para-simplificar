import { FiAlertTriangle, FiRefreshCw } from 'react-icons/fi';
import Button from './Button.jsx';

/**
 * Estado de erro reutilizável para telas que dependem de uma chamada à API.
 *
 * Diferente do estado vazio (ver `Table`'s `emptyMessage`, para "não há
 * registros"), este é para quando a própria requisição falhou — a
 * distinção importa: um erro de rede não deveria parecer "nenhum registro
 * encontrado".
 */
export default function ErrorState({
  message = 'Não foi possível carregar os dados.',
  onRetry,
  compact = false,
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-rose-200 bg-rose-50/50 text-center dark:border-rose-900/50 dark:bg-rose-950/10 ${
        compact ? 'p-6' : 'p-12'
      }`}
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-100 text-rose-500 dark:bg-rose-900/40 dark:text-rose-300">
        <FiAlertTriangle size={20} />
      </span>
      <p className="max-w-xs text-sm text-slate-600 dark:text-slate-300">{message}</p>
      {onRetry && (
        <Button variant="secondary" icon={FiRefreshCw} onClick={onRetry}>
          Tentar novamente
        </Button>
      )}
    </div>
  );
}
