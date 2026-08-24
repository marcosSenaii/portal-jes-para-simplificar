import { useEffect, useState } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiAward } from 'react-icons/fi';
import mvpService from '../../services/mvpService.js';
import modalityService from '../../services/modalityService.js';
import teamService from '../../services/teamService.js';
import { useAdminListQuery } from '../../hooks/useAdminListQuery.js';
import { useToast } from '../../context/ToastContext.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Modal from '../../components/ui/Modal.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import { SkeletonRow } from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';

const CURRENT_YEAR = new Date().getFullYear();

const EMPTY_FORM = {
  modalityId: '',
  studentId: '',
  year: CURRENT_YEAR,
  edition: `JES ${CURRENT_YEAR}`,
  justification: '',
};

export default function AdminMvps() {
  const { showToast } = useToast();

  const [modalityOptions, setModalityOptions] = useState([]);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [studentOptions, setStudentOptions] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    modalityService
      .list({ limit: 100, sortBy: 'name', order: 'ASC' })
      .then((data) => setModalityOptions(data.items.map((m) => ({ value: String(m.id), label: m.name }))))
      .catch(() => showToast('Não foi possível carregar as modalidades.', 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { result, loading, error, refetch: fetchMvps } = useAdminListQuery(
    () => mvpService.list({ page, limit: 8, sortBy: 'year', order: 'DESC' }),
    [page],
    () => showToast('Não foi possível carregar os MVPs.', 'error')
  );

  // Carrega os alunos das equipes da modalidade selecionada (select dependente).
  useEffect(() => {
    if (!form.modalityId) {
      setStudentOptions([]);
      return;
    }
    setStudentsLoading(true);
    teamService
      .list({ modalityId: form.modalityId, limit: 100 })
      .then((data) => {
        const options = data.items.flatMap((team) =>
          (team.students || []).map((s) => ({ value: String(s.id), label: `${s.name} (${team.name})` }))
        );
        setStudentOptions(options);
      })
      .catch(() => showToast('Não foi possível carregar os alunos desta modalidade.', 'error'))
      .finally(() => setStudentsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.modalityId]);

  function openCreateModal() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEditModal(mvp) {
    setEditingId(mvp.id);
    setForm({
      modalityId: String(mvp.modalityId),
      studentId: String(mvp.studentId),
      year: mvp.year,
      edition: mvp.edition,
      justification: mvp.justification || '',
    });
    setFormErrors({});
    setModalOpen(true);
  }

  function validateForm() {
    const errors = {};
    if (!form.modalityId) errors.modalityId = 'Selecione a modalidade.';
    if (!form.studentId) errors.studentId = 'Selecione o aluno destaque.';
    if (!form.year || form.year < 2000) errors.year = 'Informe um ano válido.';
    if (!form.edition.trim()) errors.edition = 'Informe a edição do JES.';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      const payload = {
        ...form,
        modalityId: Number(form.modalityId),
        studentId: Number(form.studentId),
        year: Number(form.year),
      };
      if (editingId) {
        await mvpService.update(editingId, payload);
        showToast('MVP atualizado com sucesso!', 'success');
      } else {
        await mvpService.create(payload);
        showToast('MVP eleito com sucesso!', 'success');
      }
      setModalOpen(false);
      fetchMvps();
    } catch (err) {
      showToast(err.response?.data?.message || 'Não foi possível salvar o MVP.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await mvpService.remove(deleteTarget.id);
      showToast('MVP removido.', 'success');
      setDeleteTarget(null);
      fetchMvps();
    } catch (err) {
      showToast(err.response?.data?.message || 'Não foi possível remover o MVP.', 'error');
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
            MVPs
          </h1>
        </div>
        <Button icon={FiPlus} onClick={openCreateModal}>
          Eleger MVP
        </Button>
      </div>

      {error && !loading ? (
        <ErrorState message="Não foi possível carregar os MVPs." onRetry={fetchMvps} />
      ) : (
        <>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-slate-50 dark:bg-surface-dark-elevated">
            <tr>
              {['Ano', 'Edição', 'Modalidade', 'Aluno', 'Equipe', 'Ações'].map((h) => (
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
              Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} columns={6} />)
            ) : result.items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-400">
                  Nenhum MVP eleito ainda.
                </td>
              </tr>
            ) : (
              result.items.map((mvp) => (
                <tr key={mvp.id} className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-4 py-3 font-display font-semibold text-slate-700 dark:text-slate-200">
                    {mvp.year}
                  </td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{mvp.edition}</td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{mvp.modality?.name}</td>
                  <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">
                    {mvp.student?.name}
                  </td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{mvp.student?.team?.name}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(mvp)}
                        aria-label="Editar MVP"
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-primary-600 dark:hover:bg-slate-800"
                      >
                        <FiEdit2 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(mvp)}
                        aria-label="Excluir MVP"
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

      {/* Modal de eleição/edição */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Editar MVP' : 'Eleger MVP'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button icon={FiAward} onClick={handleSubmit} loading={saving}>
              Salvar
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Select
            label="Modalidade"
            options={modalityOptions}
            value={form.modalityId}
            onChange={(e) => setForm((f) => ({ ...f, modalityId: e.target.value, studentId: '' }))}
            error={formErrors.modalityId}
          />

          <Select
            label="Aluno destaque"
            options={studentOptions}
            value={form.studentId}
            onChange={(e) => setForm((f) => ({ ...f, studentId: e.target.value }))}
            error={formErrors.studentId}
            disabled={!form.modalityId || studentsLoading}
          />
          {form.modalityId && studentOptions.length === 0 && !studentsLoading && (
            <p className="-mt-2 text-xs text-amber-600">
              Nenhum aluno cadastrado nas equipes desta modalidade.
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              type="number"
              label="Ano"
              value={form.year}
              onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
              error={formErrors.year}
            />
            <Input
              label="Edição do JES"
              placeholder={`JES ${CURRENT_YEAR}`}
              value={form.edition}
              onChange={(e) => setForm((f) => ({ ...f, edition: e.target.value }))}
              error={formErrors.edition}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Justificativa (opcional)
            </label>
            <textarea
              rows={3}
              placeholder="Por que este aluno se destacou na competição..."
              value={form.justification}
              onChange={(e) => setForm((f) => ({ ...f, justification: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 transition focus:border-primary-400 dark:border-slate-700 dark:bg-surface-dark-elevated dark:text-slate-100"
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remover MVP"
        message={
          deleteTarget
            ? `Tem certeza que deseja remover "${deleteTarget.student?.name}" do Hall da Fama (${deleteTarget.edition})?`
            : ''
        }
      />
    </div>
  );
}
