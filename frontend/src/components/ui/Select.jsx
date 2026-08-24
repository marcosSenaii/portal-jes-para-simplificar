import { forwardRef } from 'react';
import { FiChevronDown } from 'react-icons/fi';

/**
 * Select base do Portal JES.
 *
 * @param {string} label
 * @param {string} error
 * @param {{value: string, label: string}[]} options
 */
const Select = forwardRef(function Select(
  { label, error, options = [], placeholder = 'Selecione...', className = '', id, ...props },
  ref
) {
  const selectId = id || props.name;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={selectId} className="text-sm font-medium text-slate-600 dark:text-slate-300">
          {label}
        </label>
      )}

      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          className={`h-11 w-full appearance-none rounded-xl border bg-white px-3 pr-9 text-sm text-slate-800 transition focus:border-primary-400 dark:bg-surface-dark-elevated dark:text-slate-100 ${
            error ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 dark:border-slate-700'
          } ${className}`}
          {...props}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <FiChevronDown
          size={16}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
      </div>

      {error && <span className="text-xs font-medium text-rose-500">{error}</span>}
    </div>
  );
});

export default Select;
