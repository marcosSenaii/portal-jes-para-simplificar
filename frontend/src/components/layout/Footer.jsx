import Logo from '../ui/Logo.jsx';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 px-4 py-8 dark:border-slate-800">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400 md:flex-row">
        <div className="flex items-center gap-2">
          <Logo size={22} />
          <span className="font-display font-semibold text-slate-600 dark:text-slate-300">
            Portal JES
          </span>
        </div>
        <p>© {year} Jogos Estudantis SESI. Todos os direitos reservados.</p>
      </div>
    </footer>
  );
}
