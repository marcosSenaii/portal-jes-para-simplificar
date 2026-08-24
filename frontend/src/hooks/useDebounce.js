import { useEffect, useState } from 'react';

/**
 * Retorna uma versão "atrasada" do valor, útil para evitar disparar uma
 * chamada à API a cada tecla digitada em campos de busca.
 */
export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timeout);
  }, [value, delay]);

  return debounced;
}
