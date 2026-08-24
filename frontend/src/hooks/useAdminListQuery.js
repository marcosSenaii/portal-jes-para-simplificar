import { useCallback, useEffect, useState } from 'react';

const DEFAULT_RESULT = { items: [], pagination: { total: 0, totalPages: 1 } };

/**
 * Encapsula o trio `result`/`loading`/`error` + a função de busca,
 * repetido em quase todas as listagens administrativas paginadas
 * (Modalidades, Equipes, MVPs — Sprint 15).
 *
 * **Não usado em `pages/admin/Jogos.jsx`:** aquela tela tem uma camada
 * extra de polling silencioso com intervalo dinâmico (jogo ao vivo vs.
 * parado, ver Sprint 7/10) que não se encaixa bem nesse formato genérico
 * sem complicar a API do hook para um único consumidor — melhor deixar
 * como está. Ver PROJECT_RULES.md, seção 6, para a decisão completa.
 *
 * @param {() => Promise<{items: any[], pagination: object}>} queryFn
 *   Função que busca os dados — deve capturar os filtros/sort/page atuais
 *   via closure (o hook não sabe nada sobre a forma dos parâmetros).
 * @param {any[]} deps
 *   Quando algum valor mudar, um novo fetch é disparado — mesmo array que
 *   iria em um `useEffect` manual (ex: `[debouncedSearch, filtro, page]`).
 * @param {(err: unknown) => void} [onError]
 *   Chamado além de já marcar `error = true` (tipicamente para exibir um
 *   toast) — mantém a decisão de "como avisar o usuário" na página, que é
 *   quem sabe a mensagem certa para cada domínio.
 */
export function useAdminListQuery(queryFn, deps, onError) {
  const [result, setResult] = useState(DEFAULT_RESULT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await queryFn();
      setResult(data);
      setError(false);
    } catch (err) {
      setError(true);
      onError?.(err);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { result, loading, error, refetch: fetchData };
}
