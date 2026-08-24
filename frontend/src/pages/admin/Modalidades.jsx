import { useEffect, useState } from 'react';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiArrowUp, FiArrowDown } from 'react-icons/fi';
import modalityService from '../../services/modalityService.js';
import { GENDER_OPTIONS, GENDER_BADGE_VARIANT } from '../../utils/constants.js';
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

const EMPTY_FORM = { name: '', category: '', gender: '', description: '' };

export default function AdminModalidades() {
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [gender, setGender] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [order, setOrder] = useState('ASC');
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
    setPage(1);
  }, [debouncedSearch, gender]);

  const { result, loading, error, refetch: fetchModalities } = useAdminListQuery(
    () =>
      modalityService.list({
        search: debouncedSearch || undefined,
        gender: gender || undefined,
        sortBy,
        order,
        page,
        limit: 8,
      }),
    [debouncedSearch, gender, sortBy, order, page],
    () => showToast('Não foi possível carregar as modalidades.', 'error')
  );

  function toggleSort(field) {
    if (sortBy === field) {
      setOrder((o) => (o === 'ASC' ? 'DESC' : 'ASC'));
    } else {
      setSortBy(field);
      setOrder('ASC');
    }
  }

  function openCreateModal() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEditModal(modality) {
    setEditingId(modality.id);
    setForm({
      name: modality.name,
      category: modality.category,
      gender: modality.gender,
      description: modality.description || '',
    });
    setFormErrors({});
    setModalOpen(true);
  }

  function validateForm() {
    const errors = {};
    if (!form.name.trim()) errors.name = 'Informe o nome da modalidade.';
    if (!form.category.trim()) errors.category = 'Informe a categoria.';
    if (!form.gender) errors.gender = 'Selecione o naipe.';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      if (editingId) {
        await modalityService.update(editingId, form);
        showToast('Modalidade atualizada com sucesso!', 'success');
      } else {
        await modalityService.create(form);
        showToast('Modalidade criada com sucesso!', 'success');
      }
      setModalOpen(false);
      fetchModalities();
    } catch (err) {
      showToast(err.response?.data?.message || 'Não foi possível salvar a modalidade.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await modalityService.remove(deleteTarget.id);
      showToast('Modalidade excluída.', 'success');
      setDeleteTarget(null);
      fetchModalities();
    } catch (err) {
      showToast(err.response?.data?.message || 'Não foi possível excluir a modalidade.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  function SortHeader({ field, children }) {
    const active = sortBy === field;
    return (
      <button
        type="button"
        onClick={() => toggleSort(field)}
        className={`flex items-center gap-1 font-display text-xs font-semibold uppercase tracking-wide ${
          active ? 'text-primary-600 dark:text-primary-300' : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        {children}
        {active && (order === 'ASC' ? <FiArrowUp size={12} /> : <FiArrowDown size={12} />)}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="eyebrow">Painel administrativo</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-800 dark:text-white">
            Modalidades
          </h1>
        </div>
        <Button icon={FiPlus} onClick={openCreateModal}>
          Nova modalidade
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
        <div className="sm:w-48">
          <Select
            placeholder="Todos os naipes"
            options={GENDER_OPTIONS}
            value={gender}
            onChange={(e) => setGender(e.target.value)}
          />
        </div>
      </div>

      {error && !loading ? (
        <ErrorState message="Não foi possível carregar as modalidades." onRetry={fetchModalities} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-50 dark:bg-surface-dark-elevated">
                <tr>
                  <th className="px-4 py-3">
                    <SortHeader field="name">Nome</SortHeader>
                  </th>
                  <th className="px-4 py-3">
                    <SortHeader field="category">Categoria</SortHeader>
                  </th>
                  <th className="px-4 py-3">
                    <SortHeader field="gender">Naipe</SortHeader>
                  </th>
                  <th className="px-4 py-3 font-display text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} columns={4} />)
                ) : result.items.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-12 text-center text-sm text-slate-400">
                      Nenhuma modalidade cadastrada ainda.
                    </td>
                  </tr>
                ) : (
                  result.items.map((mod) => (
                    <tr key={mod.id} className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">{mod.name}</td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{mod.category}</td>
                      <td className="px-4 py-3">
                        <Badge variant={GENDER_BADGE_VARIANT[mod.gender]}>{mod.gender}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(mod)}
                            aria-label={`Editar ${mod.name}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-primary-600 dark:hover:bg-slate-800"
                          >
                            <FiEdit2 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(mod)}
                            aria-label={`Excluir ${mod.name}`}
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
        title={editingId ? 'Editar modalidade' : 'Nova modalidade'}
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
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Nome"
            placeholder="Ex: Futsal"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            error={formErrors.name}
          />
          <Input
            label="Categoria"
            placeholder="Ex: Sub-15"
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            error={formErrors.category}
          />
          <Select
            label="Naipe"
            options={GENDER_OPTIONS}
            value={form.gender}
            onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}
            error={formErrors.gender}
          />
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Descrição (opcional)
            </label>
            <textarea
              rows={3}
              placeholder="Breve descrição da modalidade..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 transition focus:border-primary-400 dark:border-slate-700 dark:bg-surface-dark-elevated dark:text-slate-100"
            />
          </div>
        </form>
      </Modal>

      {/* Confirmação de exclusão */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Excluir modalidade"
        message={`Tem certeza que deseja excluir "${deleteTarget?.name}"? Esta ação não poderá ser desfeita.`}
      />
    </div>
  );
}
