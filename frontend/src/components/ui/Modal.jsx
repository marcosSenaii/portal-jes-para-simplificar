import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiX } from 'react-icons/fi';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal base do Portal JES. Usado tanto para formulários quanto para
 * confirmações (ex: exclusão de registros).
 *
 * Acessibilidade (Sprint 16 — auditoria final):
 * - Fecha com a tecla Escape.
 * - Ao abrir, move o foco para dentro do modal (primeiro elemento focável);
 *   ao fechar, devolve o foco para quem abriu o modal — sem isso, um
 *   usuário navegando por teclado "perde o lugar" na página de trás.
 * - Tab/Shift+Tab ficam presos dentro do modal enquanto aberto (focus
 *   trap simples), para não vazar o foco para o conteúdo coberto atrás
 *   do overlay.
 *
 * @param {boolean} open
 * @param {() => void} onClose
 * @param {string} title
 */
export default function Modal({ open, onClose, title, children, footer }) {
  const dialogRef = useRef(null);
  const previouslyFocusedRef = useRef(null);
  const onCloseRef = useRef(onClose);

  // `onClose` costuma ser uma função nova a cada render da página (ex:
  // `onClose={() => setModalOpen(false)}`), inclusive a cada tecla digitada
  // num campo do formulário (o que muda o estado da página e re-renderiza).
  // Por isso o efeito abaixo NÃO depende de `onClose` diretamente — só de
  // `open` — e lê sempre a versão mais recente via este ref. Caso contrário,
  // o efeito seria desmontado/remontado a cada tecla digitada, devolvendo o
  // foco para fora do campo de texto no meio da digitação.
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    previouslyFocusedRef.current = document.activeElement;

    // Foca o primeiro elemento focável "de conteúdo" do modal (um campo do
    // formulário, por exemplo) assim que ele termina de montar/animar —
    // ignorando de propósito o botão de fechar (X) do cabeçalho, que
    // apareceria primeiro na ordem do DOM mas não é o que se espera focar
    // ao abrir um modal.
    const focusTimeout = setTimeout(() => {
      const focusable = Array.from(dialogRef.current?.querySelectorAll(FOCUSABLE_SELECTOR) || []);
      const target = focusable.find((el) => el.getAttribute('aria-label') !== 'Fechar') || dialogRef.current;
      target?.focus();
    }, 50);

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;

      const focusable = Array.from(dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR));
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimeout);
      document.removeEventListener('keydown', handleKeyDown);
      // Devolve o foco para o elemento que abriu o modal (ex: o botão
      // "Editar" da linha da tabela), para não deixar o teclado "perdido".
      previouslyFocusedRef.current?.focus?.();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/60 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-surface-dark-elevated"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-slate-800 dark:text-slate-100">
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="text-sm text-slate-600 dark:text-slate-300">{children}</div>

            {footer && <div className="mt-6 flex justify-end gap-3">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
