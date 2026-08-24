import { motion } from 'framer-motion';

/**
 * Cartão base do Portal JES — cantos arredondados, sombra suave,
 * elevação sutil no hover quando `interactive` é true.
 */
export default function Card({ children, className = '', interactive = false, ...props }) {
  return (
    <motion.div
      whileHover={interactive ? { y: -4 } : undefined}
      className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-soft transition-shadow duration-300 dark:border-slate-800 dark:bg-surface-dark-elevated dark:shadow-soft-dark ${
        interactive ? 'hover:border-accent-400/60 hover:shadow-glow cursor-pointer' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}
