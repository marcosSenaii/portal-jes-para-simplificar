import { useEffect, useState } from 'react';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiUserPlus, FiX } from 'react-icons/fi';
import teamService from '../../services/teamService.js';
import modalityService from '../../services/modalityService.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useAdminListQuery } from '../../hooks/useAdminListQuery.js';
import { useToast } from '../../context/ToastContext.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Modal from '../../components/ui/Modal.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import { SkeletonRow } from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';

const EMPTY_FORM = { name: '', modalityId: '', coachName: '', students: [] };
const EMPTY_STUDENT = { name: '', number: '', classroom: '', photo: '' };

export default function AdminEquipes() {
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [modalityFilter, setModalityFilter] = useState('');
  const [modalityOptions, setModalityOptions] = useState([]);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search);

  useEffect(() => {
    modalityService
      .list({ limit: 100, sortBy: 'name', order: 'ASC' })
      .then((data) => setModalityOptions(data.items.map((m) => ({ value: String(m.id), label: m.name }))))
      .catch(() => showToast('Não foi possível carregar as modalidades.', 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, modalityFilter]);

  const { result, loading, error, refetch: fetchTeams } = useAdminListQuery(
    () =>
      teamService.list({
        search: debouncedSearch || undefined,
        modalityId: modalityFilter || undefined,
        page,
        limit: 8,
      }),
    [debouncedSearch, modalityFilter, page],
    () => showToast('Não foi possível carregar as equipes.', 'error')
  );

  function openCreateModal() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEditModal(team) {
    setEditingId(team.id);
    setForm({
      name: team.name,
      modalityId: String(team.modalityId),
      coachName: team.coachName,
      students: (team.students || []).map((s) => ({
        id: s.id,
        name: s.name,
        number: s.number || '',
        classroom: s.classroom || '',
        photo: s.photo || '',
      })),
    });
    setFormErrors({});
    setModalOpen(true);
  }

  function addStudentRow() {
    setForm((f) => ({ ...f, students: [...f.students, { ...EMPTY_STUDENT }] }));
  }

  function updateStudentRow(index, field, value) {
    setForm((f) => {
      const students = [...f.students];
      students[index] = { ...students[index], [field]: value };
      return { ...f, students };
    });
  }

  function removeStudentRow(index) {
    setForm((f) => ({ ...f, students: f.students.filter((_, i) => i !== index) }));
  }

  function validateForm() {
    const errors = {};
    if (!form.name.trim()) errors.name = 'Informe o nome da equipe.';
    if (!form.modalityId) errors.modalityId = 'Selecione a modalidade.';
    if (!form.coachName.trim()) errors.coachName = 'Informe o professor responsável.';

    const studentErrors = form.students.map((s) => (!s.name.trim() ? 'Nome obrigatório' : null));
    if (studentErrors.some(Boolean)) errors.students = studentErrors;

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      const payload = { ...form, modalityId: Number(form.modalityId) };
      if (editingId) {
        await teamService.update(editingId, payload);
        showToast('Equipe atualizada com sucesso!', 'success');
      } else {
        await teamService.create(payload);
        showToast('Equipe criada com sucesso!', 'success');
      }
      setModalOpen(false);
      fetchTeams();
    } catch (err) {
      showToast(err.response?.data?.message || 'Não foi possível salvar a equipe.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await teamService.remove(deleteTarget.id);
      showToast('Equipe excluída.', 'success');
      setDeleteTarget(null);
      fetchTeams();
    } catch (err) {
      showToast(err.response?.data?.message || 'Não foi possível excluir a equipe.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="eyebrow">Painel administrativo</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-800 dark:text-white">
            Equipes
          </h1>
        </div>
        <Button icon={FiPlus} onClick={openCreateModal}>
          Nova equipe
        </Button>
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
        <div className="sm:w-56">
          <Select
            placeholder="Todas as modalidades"
            options={modalityOptions}
            value={modalityFilter}
            onChange={(e) => setModalityFilter(e.target.value)}
          />
        </div>
      </div>

      {error && !loading ? (
        <ErrorState message="Não foi possível carregar as equipes." onRetry={fetchTeams} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-50 dark:bg-surface-dark-elevated">
                <tr>
                  {['Equipe', 'Modalidade', 'Professor', 'Alunos', 'Ações'].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 font-display text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} columns={5} />)
                ) : result.items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-400">
                      Nenhuma equipe cadastrada ainda.
                    </td>
                  </tr>
                ) : (
                  result.items.map((team) => (
                    <tr key={team.id} className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">{team.name}</td>
                      <td className="px-4 py-3">
                        {team.modality && <Badge variant="scheduled">{team.modality.name}</Badge>}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{team.coachName}</td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                        {team.students?.length || 0}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(team)}
                            aria-label={`Editar ${team.name}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-primary-600 dark:hover:bg-slate-800"
                          >
                            <FiEdit2 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(team)}
                            aria-label={`Excluir ${team.name}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                          >
                            <FiTrash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={result.pagination.page}
            totalPages={result.pagination.totalPages}
            total={result.pagination.total}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Modal de criação/edição */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Editar equipe' : 'Nova equipe'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit} loading={saving}>
              Salvar
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="flex max-h-[65vh] flex-col gap-4 overflow-y-auto pr-1">
          <Input
            label="Nome da equipe"
            placeholder="Ex: Equipe A"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            error={formErrors.name}
          />
          <Select
            label="Modalidade"
            options={modalityOptions}
            value={form.modalityId}
            onChange={(e) => setForm((f) => ({ ...f, modalityId: e.target.value }))}
            error={formErrors.modalityId}
          />
          <Input
            label="Professor responsável"
            placeholder="Ex: Prof. Carlos"
            value={form.coachName}
            onChange={(e) => setForm((f) => ({ ...f, coachName: e.target.value }))}
            error={formErrors.coachName}
          />

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
                Alunos
              </label>
              <Button type="button" variant="ghost" size="sm" icon={FiUserPlus} onClick={addStudentRow}>
                Adicionar aluno
              </Button>
            </div>

            {form.students.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-400 dark:border-slate-700">
                Nenhum aluno adicionado ainda.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {form.students.map((student, index) => (
                  <div
                    key={student.id ?? `new-${index}`}
                    className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Aluno {index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeStudentRow(index)}
                        aria-label="Remover aluno"
                        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-slate-800"
                      >
                        <FiX size={14} />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="col-span-2">
                        <Input
                          placeholder="Nome do aluno"
                          value={student.name}
                          onChange={(e) => updateStudentRow(index, 'name', e.target.value)}
                          error={formErrors.students?.[index] || undefined}
                        />
                      </div>
                      <Input
                        placeholder="Número"
                        value={student.number}
                        onChange={(e) => updateStudentRow(index, 'number', e.target.value)}
                      />
                      <Input
                        placeholder="Turma"
                        value={student.classroom}
                        onChange={(e) => updateStudentRow(index, 'classroom', e.target.value)}
                      />
                      <div className="col-span-2">
                        <Input
                          placeholder="URL da foto (opcional)"
                          value={student.photo}
                          onChange={(e) => updateStudentRow(index, 'photo', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* Confirmação de exclusão */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Excluir equipe"
        message={`Tem certeza que deseja excluir "${deleteTarget?.name}"? Todos os alunos vinculados também serão removidos.`}
      />
    </div>
  );
}
