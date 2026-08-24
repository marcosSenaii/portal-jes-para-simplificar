import { useCallback, useEffect, useState } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiTarget } from 'react-icons/fi';
import matchService from '../../services/matchService.js';
import modalityService from '../../services/modalityService.js';
import teamService from '../../services/teamService.js';
import { useToast } from '../../context/ToastContext.jsx';
import { usePolling } from '../../hooks/usePolling.js';
import {
  PHASE_OPTIONS,
  STATUS_OPTIONS,
  STATUS_LABEL,
  STATUS_BADGE_VARIANT,
} from '../../utils/constants.js';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Modal from '../../components/ui/Modal.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import { SkeletonRow } from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import ScoreUpdateModal from '../../components/domain/ScoreUpdateModal.jsx';

const LIVE_POLL_MS = 8000;
const IDLE_POLL_MS = 30000;

const EMPTY_FORM = {
  modalityId: '',
  teamAId: '',
  teamBId: '',
  location: '',
  date: '',
  time: '',
  phase: 'grupos',
  status: 'agendado',
};

function formatDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
}

export default function AdminJogos() {
  const { showToast } = useToast();

  const [modalityFilter, setModalityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalityOptions, setModalityOptions] = useState([]);
  const [page, setPage] = useState(1);

  const [result, setResult] = useState({ items: [], pagination: { total: 0, totalPages: 1 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [teamOptions, setTeamOptions] = useState([]);
  const [teamsLoading, setTeamsLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [scoreTarget, setScoreTarget] = useState(null);
  const [scoreSaving, setScoreSaving] = useState(false);

  useEffect(() => {
    modalityService
      .list({ limit: 100, sortBy: 'name', order: 'ASC' })
      .then((data) => setModalityOptions(data.items.map((m) => ({ value: String(m.id), label: m.name }))))
      .catch(() => showToast('Não foi possível carregar as modalidades.', 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setPage(1);
  }, [modalityFilter, statusFilter]);

  const fetchMatches = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      try {
        const data = await matchService.list({
          modalityId: modalityFilter || undefined,
          status: statusFilter || undefined,
          page,
          limit: 8,
        });
        setResult(data);
        setError(false);
      } catch {
        // Falhas silenciosas (polling em segundo plano) não derrubam a tela
        // com um estado de erro — só avisamos e mantemos os últimos dados
        // válidos visíveis; um erro na carga inicial/manual, sim, substitui
        // a lista por um estado de erro com opção de tentar novamente.
        if (!silent) {
          showToast('Não foi possível carregar os jogos.', 'error');
          setError(true);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [modalityFilter, statusFilter, page] // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    fetchMatches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalityFilter, statusFilter, page]);

  const hasLiveMatch = result.items.some((m) => m.status === 'em_andamento');
  // Placar em tempo real (Sprint 7): mantém a lista sincronizada automaticamente,
  // útil quando outro administrador atualiza um jogo pelo celular durante o evento.
  usePolling(() => fetchMatches({ silent: true }), hasLiveMatch ? LIVE_POLL_MS : IDLE_POLL_MS);

  // Carrega as equipes da modalidade selecionada no formulário (selects dependentes).
  useEffect(() => {
    if (!form.modalityId) {
      setTeamOptions([]);
      return;
    }
    setTeamsLoading(true);
    teamService
      .list({ modalityId: form.modalityId, limit: 100, sortBy: 'name', order: 'ASC' })
      .then((data) => setTeamOptions(data.items.map((t) => ({ value: String(t.id), label: t.name }))))
      .catch(() => showToast('Não foi possível carregar as equipes desta modalidade.', 'error'))
      .finally(() => setTeamsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.modalityId]);

  function openCreateModal() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEditModal(match) {
    setEditingId(match.id);
    setForm({
      modalityId: String(match.modalityId),
      teamAId: String(match.teamAId),
      teamBId: String(match.teamBId),
      location: match.location,
      date: match.date,
      time: match.time?.slice(0, 5) || '',
      phase: match.phase,
      status: match.status,
    });
    setFormErrors({});
    setModalOpen(true);
  }

  function validateForm() {
    const errors = {};
    if (!form.modalityId) errors.modalityId = 'Selecione a modalidade.';
    if (!form.teamAId) errors.teamAId = 'Selecione a equipe A.';
    if (!form.teamBId) errors.teamBId = 'Selecione a equipe B.';
    if (form.teamAId && form.teamAId === form.teamBId) {
      errors.teamBId = 'Uma equipe não pode jogar contra si mesma.';
    }
    if (!form.location.trim()) errors.location = 'Informe o local.';
    if (!form.date) errors.date = 'Informe a data.';
    if (!form.time) errors.time = 'Informe o horário.';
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
        teamAId: Number(form.teamAId),
        teamBId: Number(form.teamBId),
      };
      if (editingId) {
        await matchService.update(editingId, payload);
        showToast('Jogo atualizado com sucesso!', 'success');
      } else {
        await matchService.create(payload);
        showToast('Jogo criado com sucesso!', 'success');
      }
      setModalOpen(false);
      fetchMatches();
    } catch (err) {
      showToast(err.response?.data?.message || 'Não foi possível salvar o jogo.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await matchService.remove(deleteTarget.id);
      showToast('Jogo excluído.', 'success');
      setDeleteTarget(null);
      fetchMatches();
    } catch (err) {
      showToast(err.response?.data?.message || 'Não foi possível excluir o jogo.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  async function handleScoreSave(payload) {
    if (!scoreTarget) return;
    setScoreSaving(true);
    try {
      const { advancement } = await matchService.updateScore(scoreTarget.id, payload);
      showToast('Placar atualizado!', 'success');
      if (advancement?.advanced) {
        showToast('Vencedor avançou automaticamente para a próxima fase!', 'info');
      }
      setScoreTarget(null);
      fetchMatches();
    } catch (err) {
      showToast(err.response?.data?.message || 'Não foi possível atualizar o placar.', 'error');
    } finally {
      setScoreSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="eyebrow">Painel administrativo</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-800 dark:text-white">
            Jogos
          </h1>
        </div>
        <Button icon={FiPlus} onClick={openCreateModal}>
          Novo jogo
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <Select
            placeholder="Todas as modalidades"
            options={modalityOptions}
            value={modalityFilter}
            onChange={(e) => setModalityFilter(e.target.value)}
          />
        </div>
        <div className="sm:w-52">
          <Select
            placeholder="Todos os status"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </div>
      </div>

      {error && !loading ? (
        <ErrorState message="Não foi possível carregar os jogos." onRetry={() => fetchMatches()} />
      ) : (
        <>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="bg-slate-50 dark:bg-surface-dark-elevated">
            <tr>
              {['Modalidade', 'Confronto', 'Local', 'Data/Hora', 'Fase', 'Status', 'Ações'].map((h) => (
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
              Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} columns={7} />)
            ) : result.items.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-400">
                  Nenhum jogo cadastrado ainda.
                </td>
              </tr>
            ) : (
              result.items.map((match) => (
                <tr key={match.id} className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{match.modality?.name}</td>
                  <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">
                    {match.teamA?.name} <span className="text-slate-300 dark:text-slate-600">×</span>{' '}
                    {match.teamB?.name}
                  </td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{match.location}</td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                    {formatDate(match.date)} às {match.time?.slice(0, 5)}
                  </td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400 capitalize">{match.phase}</td>
                  <td className="px-4 py-3">
                    <Badge variant={STATUS_BADGE_VARIANT[match.status]} pulse={match.status === 'em_andamento'}>
                      {STATUS_LABEL[match.status]}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setScoreTarget(match)}
                        aria-label="Atualizar placar"
                        title="Atualizar placar"
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                      >
                        <FiTarget size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(match)}
                        aria-label="Editar jogo"
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-primary-600 dark:hover:bg-slate-800"
                      >
                        <FiEdit2 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(match)}
                        aria-label="Excluir jogo"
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
        title={editingId ? 'Editar jogo' : 'Novo jogo'}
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
          <Select
            label="Modalidade"
            options={modalityOptions}
            value={form.modalityId}
            onChange={(e) =>
              setForm((f) => ({ ...f, modalityId: e.target.value, teamAId: '', teamBId: '' }))
            }
            error={formErrors.modalityId}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Equipe A"
              options={teamOptions}
              value={form.teamAId}
              onChange={(e) => setForm((f) => ({ ...f, teamAId: e.target.value }))}
              error={formErrors.teamAId}
              disabled={!form.modalityId || teamsLoading}
            />
            <Select
              label="Equipe B"
              options={teamOptions}
              value={form.teamBId}
              onChange={(e) => setForm((f) => ({ ...f, teamBId: e.target.value }))}
              error={formErrors.teamBId}
              disabled={!form.modalityId || teamsLoading}
            />
          </div>
          {form.modalityId && teamOptions.length === 0 && !teamsLoading && (
            <p className="-mt-2 text-xs text-amber-600">
              Esta modalidade ainda não possui equipes cadastradas.
            </p>
          )}

          <Input
            label="Local"
            placeholder="Ex: Quadra 1"
            value={form.location}
            onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
            error={formErrors.location}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              type="date"
              label="Data"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              error={formErrors.date}
            />
            <Input
              type="time"
              label="Horário"
              value={form.time}
              onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
              error={formErrors.time}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Fase"
              options={PHASE_OPTIONS}
              value={form.phase}
              onChange={(e) => setForm((f) => ({ ...f, phase: e.target.value }))}
            />
            <Select
              label="Status"
              options={STATUS_OPTIONS}
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
            />
          </div>
        </form>
      </Modal>

      <ScoreUpdateModal
        match={scoreTarget}
        open={Boolean(scoreTarget)}
        onClose={() => setScoreTarget(null)}
        onSave={handleScoreSave}
        saving={scoreSaving}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Excluir jogo"
        message={
          deleteTarget
            ? `Tem certeza que deseja excluir "${deleteTarget.teamA?.name} × ${deleteTarget.teamB?.name}"?`
            : ''
        }
      />
    </div>
  );
}
