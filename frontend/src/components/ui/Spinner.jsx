/**
 * Spinner de carregamento. Use `fullScreen` para overlays de página inteira
 * (ex: aguardando resposta da API antes de exibir o conteúdo).
 */
export default function Spinner({ size = 24, fullScreen = false, label = 'Carregando...' }) {
  const spinner = (
    <div className="flex flex-col items-center gap-3 text-primary-500 dark:text-primary-300">
      <div
        className="animate-spin rounded-full border-2 border-current border-t-transparent"
        style={{ width: size, height: size }}
      />
      {label && <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>}
    </div>
  );

  if (!fullScreen) return spinner;

  return (
    <div className="flex min-h-[40vh] w-full items-center justify-center">
      {spinner}
    </div>
  );
}
