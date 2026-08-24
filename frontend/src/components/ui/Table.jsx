import { FiInbox } from 'react-icons/fi';

/**
 * Tabela genérica do Portal JES.
 *
 * @param {{key: string, label: string, render?: (row) => React.ReactNode}[]} columns
 * @param {object[]} data
 * @param {string} emptyMessage
 */
export default function Table({ columns, data = [], emptyMessage = 'Nenhum registro encontrado.' }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="bg-slate-50 dark:bg-surface-dark-elevated">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className="px-4 py-3 font-display text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-12">
                <div className="flex flex-col items-center gap-2 text-slate-400 dark:text-slate-500">
                  <FiInbox size={28} />
                  <p className="text-sm">{emptyMessage}</p>
                </div>
              </td>
            </tr>
          ) : (
            data.map((row, i) => (
              <tr key={row.id ?? i} className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50">
                {columns.map((col) => (
                  <td key={col.key} className="px-4 py-3 text-slate-700 dark:text-slate-200">
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
