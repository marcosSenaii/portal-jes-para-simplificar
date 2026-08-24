import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';

/**
 * Paginação simples, reutilizada em todas as listagens administrativas.
 *
 * @param {number} page - página atual (1-indexed)
 * @param {number} totalPages
 * @param {number} total - total de registros
 * @param {(page: number) => void} onPageChange
 */
export default function Pagination({ page, totalPages, total, onPageChange }) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-1 pt-4 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row">
      <span>
        {total} {total === 1 ? 'registro' : 'registros'} — página {page} de {totalPages}
      </span>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Página anterior"
          className="rounded-lg p-2 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-slate-800"
        >
          <FiChevronLeft size={16} />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Próxima página"
          className="rounded-lg p-2 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-slate-800"
        >
          <FiChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
