import { motion } from 'framer-motion';
import { FiLoader } from 'react-icons/fi';

const VARIANTS = {
  primary:
    'bg-primary-500 text-white hover:bg-primary-600 shadow-soft dark:shadow-soft-dark focus-visible:ring-primary-400',
  accent:
    'bg-accent-400 text-ink-950 hover:bg-accent-300 shadow-soft dark:shadow-soft-dark focus-visible:ring-accent-300',
  secondary:
    'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 dark:bg-surface-dark-elevated dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800',
  ghost:
    'bg-transparent text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
  danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-soft',
};

const SIZES = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
};

/**
 * Botão base do Portal JES.
 *
 * @param {'primary'|'accent'|'secondary'|'ghost'|'danger'} variant
 * @param {'sm'|'md'|'lg'} size
 * @param {boolean} loading - exibe spinner e desabilita o botão
 * @param {React.ElementType} icon - ícone opcional (react-icons)
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  className = '',
  children,
  disabled,
  ...props
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      whileHover={{ y: -1 }}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center rounded-xl font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading ? (
        <FiLoader className="animate-spin" size={16} />
      ) : (
        Icon && <Icon size={16} />
      )}
      {children}
    </motion.button>
  );
}
