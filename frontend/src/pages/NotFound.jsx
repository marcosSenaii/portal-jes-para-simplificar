import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiHome } from 'react-icons/fi';
import Button from '../components/ui/Button.jsx';
import Logo from '../components/ui/Logo.jsx';

export default function NotFound() {
  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col items-center gap-4"
      >
        <Logo size={44} className="opacity-40" />
        <p className="font-display text-7xl font-extrabold text-primary-500/20 dark:text-primary-300/20">
          404
        </p>
        <h1 className="font-display text-xl font-bold text-slate-800 dark:text-white">
          Essa jogada saiu do campo
        </h1>
        <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">
          A página que você procura não existe ou ainda será construída em uma
          próxima sprint.
        </p>
        <Link to="/">
          <Button icon={FiHome}>Voltar para o início</Button>
        </Link>
      </motion.div>
    </div>
  );
}
