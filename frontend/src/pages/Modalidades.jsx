import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiSearch, FiActivity } from 'react-icons/fi';
import modalityService from '../services/modalityService.js';
import { GENDER_OPTIONS, GENDER_BADGE_VARIANT } from '../utils/constants.js';
import { useDebounce } from '../hooks/useDebounce.js';
import Input from '../components/ui/Input.jsx';
import Select from '../components/ui/Select.jsx';
import Card from '../components/ui/Card.jsx';
import Badge from '../components/ui/Badge.jsx';
import { SkeletonCard } from '../components/ui/Skeleton.jsx';
import Pagination from '../components/ui/Pagination.jsx';

/**
 * Página pública de Modalidades. Acesso de visualização, sem necessidade de login
 * (conforme regra de negócio: usuário comum tem acesso apenas de consulta).
 */
export default function Modalidades() {
  const [search, setSearch] = useState('');
  const [gender, setGender] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ items: [], pagination: { total: 0, totalPages: 1 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const debouncedSearch = useDebounce(search);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, gender]);

  useEffect(() => {
    let cancelled = false;

    async function fetchModalities() {
      setLoading(true);
      setError(null);
      try {
        const data = await modalityService.list({
          search: debouncedSearch || undefined,
          gender: gender || undefined,
          page,
          limit: 9,
        });
        if (!cancelled) setResult(data);
      } catch {
        if (!cancelled) setError('Não foi possível carregar as modalidades. Tente novamente.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchModalities();
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, gender, page]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div>
        <p className="eyebrow">Portal JES</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-800 dark:text-white md:text-3xl">
          Modalidades
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Confira todas as modalidades esportivas dos Jogos Estudantis SESI.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <Input
            placeholder="Buscar por nome..."
            icon={FiSearch}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="sm:w-48">
          <Select
            placeholder="Todos os naipes"
            options={GENDER_OPTIONS}
            value={gender}
            onChange={(e) => setGender(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400">
          {error}
        </p>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : result.items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-200 py-16 text-slate-400 dark:border-slate-800">
          <FiActivity size={28} />
          <p className="text-sm">Nenhuma modalidade encontrada.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((mod, i) => (
            <motion.div
              key={mod.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: i * 0.04 }}
            >
              <Card className="h-full">
                <div className="mb-3 flex items-start justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-slate-800 dark:text-white">
                    {mod.name}
                  </h3>
                  <Badge variant={GENDER_BADGE_VARIANT[mod.gender]}>{mod.gender}</Badge>
                </div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  {mod.category}
                </p>
                {mod.description && (
                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{mod.description}</p>
                )}
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <Pagination
        page={result.pagination.page}
        totalPages={result.pagination.totalPages}
        total={result.pagination.total}
        onPageChange={setPage}
      />
    </div>
  );
}
