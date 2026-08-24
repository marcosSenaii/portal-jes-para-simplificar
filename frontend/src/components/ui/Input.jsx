import { forwardRef } from 'react';

/**
 * Campo de texto base do Portal JES.
 *
 * @param {string} label
 * @param {string} error - mensagem de erro, se houver
 * @param {React.ElementType} icon - ícone opcional (react-icons)
 */
const Input = forwardRef(function Input(
  { label, error, icon: Icon, className = '', id, ...props },
  ref
) {
  const inputId = id || props.name;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-slate-600 dark:text-slate-300">
          {label}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <Icon
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
        )}
        <input
          ref={ref}
          id={inputId}
          className={`h-11 w-full rounded-xl border bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-primary-400 dark:bg-surface-dark-elevated dark:text-slate-100 dark:placeholder:text-slate-500 ${
            Icon ? 'pl-9' : ''
          } ${
            error
              ? 'border-rose-400 focus:border-rose-500'
              : 'border-slate-200 dark:border-slate-700'
          } ${className}`}
          {...props}
        />
      </div>

      {error && <span className="text-xs font-medium text-rose-500">{error}</span>}
    </div>
  );
});

export default Input;
