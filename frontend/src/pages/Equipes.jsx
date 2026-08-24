import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiSearch, FiUsers, FiUser } from 'react-icons/fi';
import teamService from '../services/teamService.js';
import modalityService from '../services/modalityService.js';
import { useDebounce } from '../hooks/useDebounce.js';
import Input from '../components/ui/Input.jsx';
import Select from '../components/ui/Select.jsx';
import Card from '../components/ui/Card.jsx';
import Badge from '../components/ui/Badge.jsx';
import Modal from '../components/ui/Modal.jsx';
import { SkeletonCard } from '../components/ui/Skeleton.jsx';
import Pagination from '../components/ui/Pagination.jsx';

/**
 * Página pública de Equipes. Acesso de visualização, sem necessidade de login.
 */
export default function Equipes() {
  const [search, setSearch] = useState('');
  const [modalityId, setModalityId] = useState('');
  const [modalityOptions, setModalityOptions] = useState([]);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ items: [], pagination: { total: 0, totalPages: 1 } });
  const [loading, setLoading] = useState(true);
  const [selectedTeam, setSelectedTeam] = useState(null);

  const debouncedSearch = useDebounce(search);

  useEffect(() => {
    modalityService
      .list({ limit: 100, sortBy: 'name', order: 'ASC' })
      .then((data) => setModalityOptions(data.items.map((m) => ({ value: String(m.id), label: m.name }))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, modalityId]);

  useEffect(() => {
    let cancelled = false;

    async function fetchTeams() {
      setLoading(true);
      try {
        const data = await teamService.list({
          search: debouncedSearch || undefined,
          modalityId: modalityId || undefined,
          page,
          limit: 9,
        });
        if (!cancelled) setResult(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchTeams();
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, modalityId, page]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div>
        <p className="eyebrow">Portal JES</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-800 dark:text-white md:text-3xl">
          Equipes
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Times, alunos e professores responsáveis de cada modalidade.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <Input
            placeholder="Buscar por nome da equipe..."
            icon={FiSearch}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="sm:w-56">
          <Select
            placeholder="Todas as modalidades"
            options={modalityOptions}
            value={modalityId}
            onChange={(e) => setModalityId(e.target.value)}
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
          <FiUsers size={28} />
          <p className="text-sm">Nenhuma equipe encontrada.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((team, i) => (
            <motion.div
              key={team.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: i * 0.04 }}
            >
              <Card interactive className="h-full" onClick={() => setSelectedTeam(team)}>
                <div className="mb-3 flex items-start justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-slate-800 dark:text-white">
                    {team.name}
                  </h3>
                  {team.modality && <Badge variant="scheduled">{team.modality.name}</Badge>}
                </div>
                <p className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                  <FiUser size={13} /> Prof. {team.coachName}
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                  <FiUsers size={13} /> {team.students?.length || 0} aluno(s)
                </p>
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

      <Modal
        open={Boolean(selectedTeam)}
        onClose={() => setSelectedTeam(null)}
        title={selectedTeam?.name}
      >
        {selectedTeam && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {selectedTeam.modality && <Badge variant="scheduled">{selectedTeam.modality.name}</Badge>}
              <span className="text-sm text-slate-500 dark:text-slate-400">
                Prof. {selectedTeam.coachName}
              </span>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Alunos
              </p>
              {selectedTeam.students?.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {selectedTeam.students.map((student) => (
                    <li
                      key={student.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 dark:border-slate-800"
                    >
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {student.name}
                      </span>
                      <span className="text-xs text-slate-400">
                        {[student.number && `nº ${student.number}`, student.classroom]
                          .filter(Boolean)
                          .join(' • ')}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-400">Nenhum aluno cadastrado.</p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
