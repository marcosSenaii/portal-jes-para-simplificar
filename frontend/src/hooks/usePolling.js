import { useEffect, useRef } from 'react';

/**
 * Reexecuta `callback` a cada `intervalMs`, enquanto `enabled` for true.
 * É a estratégia de "tempo real" adotada no Portal JES (polling via Axios/Context,
 * conforme definido em PROJECT_RULES.md, seção 4) — sem depender de WebSocket,
 * mantendo a stack simples (REST API).
 *
 * Usado hoje na página pública de Jogos; Classificação (Sprint 8), Chaveamento
 * (Sprint 9) e Dashboard (Sprint 10) devem reutilizar o mesmo hook, já que
 * todos são apenas consultas derivadas dos jogos.
 *
 * @param {() => void} callback
 * @param {number} intervalMs - use 0/null para desativar o polling.
 * @param {boolean} enabled
 */
export function usePolling(callback, intervalMs, enabled = true) {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled || !intervalMs) return undefined;

    const id = setInterval(() => savedCallback.current(), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, enabled]);
}
