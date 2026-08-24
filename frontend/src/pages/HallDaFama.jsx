import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiAward, FiUser } from 'react-icons/fi';
import mvpService from '../services/mvpService.js';
import modalityService from '../services/modalityService.js';
import Select from '../components/ui/Select.jsx';
import Card from '../components/ui/Card.jsx';
import Badge from '../components/ui/Badge.jsx';
import { SkeletonCard } from '../components/ui/Skeleton.jsx';
import Pagination from '../components/ui/Pagination.jsx';

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 6 }, (_, i) => ({
  value: String(CURRENT_YEAR - i),
  label: String(CURRENT_YEAR - i),
}));

function MvpPhoto({ student }) {
  if (student?.photo) {
    return (
      <img
        src={student.photo}
        alt={student.name}
        className="h-16 w-16 rounded-full border-2 border-gold-400 object-cover"
      />
    );
  }
  return (
    <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-gold-400 bg-gold-400/10 text-gold-500 dark:text-gold-400">
      <FiUser size={26} />
    </div>
  );
}

/**
 * Hall da Fama — histórico permanente de MVPs de todas as edições do JES.
 */
export default function HallDaFama() {
  const [modalityId, setModalityId] = useState('');
  const [year, setYear] = useState('');
  const [modalityOptions, setModalityOptions] = useState([]);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ items: [], pagination: { total: 0, totalPages: 1 } });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    modalityService
      .list({ limit: 100, sortBy: 'name', order: 'ASC' })
      .then((data) => setModalityOptions(data.items.map((m) => ({ value: String(m.id), label: m.name }))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setPage(1);
  }, [modalityId, year]);

  useEffect(() => {
    let cancelled = false;

    async function fetchMvps() {
      setLoading(true);
      try {
        const data = await mvpService.list({
          modalityId: modalityId || undefined,
          year: year || undefined,
          page,
          limit: 9,
        });
        if (!cancelled) setResult(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchMvps();
    return () => {
      cancelled = true;
    };
  }, [modalityId, year, page]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="text-center">
        <p className="eyebrow">Portal JES</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-800 dark:text-white md:text-3xl">
          Hall da Fama
        </h1>
        <p className="mx-auto mt-1 max-w-lg text-sm text-slate-500 dark:text-slate-400">
          Os destaques esportivos eleitos em cada edição dos Jogos Estudantis SESI.
        </p>
      </div>

      <div className="mx-auto flex w-full max-w-md flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <Select
            placeholder="Todas as modalidades"
            options={modalityOptions}
            value={modalityId}
            onChange={(e) => setModalityId(e.target.value)}
          />
        </div>
        <div className="sm:w-40">
          <Select
            placeholder="Todos os anos"
            options={YEAR_OPTIONS}
            value={year}
            onChange={(e) => setYear(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : result.items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-200 py-16 text-slate-400 dark:border-slate-800">
          <FiAward size={28} />
          <p className="text-sm">Nenhum MVP eleito ainda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((mvp, i) => (
            <motion.div
              key={mvp.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: i * 0.05 }}
            >
              <Card className="flex h-full flex-col items-center gap-3 text-center">
                <MvpPhoto student={mvp.student} />

                <div>
                  <h3 className="font-display text-base font-semibold text-slate-800 dark:text-white">
                    {mvp.student?.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{mvp.student?.team?.name}</p>
                </div>

                <div className="flex flex-wrap justify-center gap-1.5">
                  <Badge variant="scheduled">{mvp.modality?.name}</Badge>
                  <Badge variant="warning">{mvp.edition}</Badge>
                </div>

                {mvp.justification && (
                  <p className="text-sm italic text-slate-500 dark:text-slate-400">
                    &ldquo;{mvp.justification}&rdquo;
                  </p>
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
