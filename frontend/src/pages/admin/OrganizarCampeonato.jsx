import { Link } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { FiShuffle, FiPlus, FiX, FiCheckCircle, FiAlertTriangle } from 'react-icons/fi';
import modalityService from '../../services/modalityService.js';
import teamService from '../../services/teamService.js';
import matchService from '../../services/matchService.js';
import { useToast } from '../../context/ToastContext.jsx';
import { GENERATION_TYPE_OPTIONS, PHASE_OPTIONS } from '../../utils/constants.js';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Card from '../../components/ui/Card.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import Spinner from '../../components/ui/Spinner.jsx';

const INITIAL_FORM = {
  modalityId: '',
  type: 'grupos',
  phase: 'oitavas',
  date: '',
  startTime: '',
  intervalMinutes: 30,
};

export default function OrganizarCampeonato() {
  const { showToast } = useToast();

  const [modalityOptions, setModalityOptions] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);

  const [teams, setTeams] = useState([]);
  const [selectedTeamIds, setSelectedTeamIds] = useState([]);
  const [teamsLoading, setTeamsLoading] = useState(false);

  const [locations, setLocations] = useState(['']);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    modalityService
      .list({ limit: 100, sortBy: 'name', order: 'ASC' })
      .then((data) => setModalityOptions(data.items.map((m) => ({ value: String(m.id), label: m.name }))))
      .catch(() => showToast('Não foi possível carregar as modalidades.', 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setResult(null);
    if (!form.modalityId) {
      setTeams([]);
      setSelectedTeamIds([]);
      return;
    }
    setTeamsLoading(true);
    teamService
      .list({ modalityId: form.modalityId, limit: 100, sortBy: 'name', order: 'ASC' })
      .then((data) => {
        setTeams(data.items);
        setSelectedTeamIds(data.items.map((t) => t.id));
      })
      .catch(() => showToast('Não foi possível carregar as equipes desta modalidade.', 'error'))
      .finally(() => setTeamsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.modalityId]);

  function toggleTeam(id) {
    setSelectedTeamIds((current) =>
      current.includes(id) ? current.filter((t) => t !== id) : [...current, id]
    );
  }

  function updateLocation(index, value) {
    setLocations((current) => current.map((loc, i) => (i === index ? value : loc)));
  }

  function addLocation() {
    setLocations((current) => [...current, '']);
  }

  function removeLocation(index) {
    setLocations((current) => current.filter((_, i) => i !== index));
  }

  const estimatedMatches = useMemo(() => {
    const n = selectedTeamIds.length;
    if (n < 2) return 0;
    return form.type === 'grupos' ? (n * (n - 1)) / 2 : Math.floor(n / 2);
  }, [selectedTeamIds, form.type]);

  const cleanLocations = locations.map((l) => l.trim()).filter(Boolean);

  function validate() {
    if (!form.modalityId) return 'Selecione a modalidade.';
    if (selectedTeamIds.length < 2) return 'Selecione ao menos 2 equipes.';
    if (cleanLocations.length === 0) return 'Informe ao menos um local (quadra/ginásio).';
    if (!form.date) return 'Informe a data.';
    if (!form.startTime) return 'Informe o horário inicial.';
    return null;
  }

  function handleGenerateClick() {
    const error = validate();
    if (error) {
      showToast(error, 'error');
      return;
    }
    setConfirmOpen(true);
  }

  async function handleConfirmGenerate() {
    setGenerating(true);
    try {
      const data = await matchService.generate({
        modalityId: Number(form.modalityId),
        type: form.type,
        phase: form.type === 'eliminatoria' ? form.phase : undefined,
        teamIds: selectedTeamIds,
        locations: cleanLocations,
        date: form.date,
        startTime: form.startTime,
        intervalMinutes: Number(form.intervalMinutes) || 30,
      });
      setResult(data);
      setConfirmOpen(false);
      showToast(`${data.created.length} confronto(s) gerado(s) com sucesso!`, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Não foi possível gerar os confrontos.', 'error');
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="eyebrow">Painel administrativo</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-800 dark:text-white">
          Organizar Campeonato
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Gere os confrontos automaticamente (todos contra todos ou sorteio eliminatório) ou
          organize-os manualmente na tela de{' '}
          <Link to="/admin/jogos" className="font-medium text-primary-600 hover:underline dark:text-primary-300">
            Jogos
          </Link>
          .
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card className="flex flex-col gap-5">
          <Select
            label="Modalidade"
            options={modalityOptions}
            value={form.modalityId}
            onChange={(e) => setForm((f) => ({ ...f, modalityId: e.target.value }))}
          />

          <Select
            label="Tipo de geração"
            options={GENERATION_TYPE_OPTIONS}
            value={form.type}
            onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
          />

          {form.type === 'eliminatoria' && (
            <Select
              label="Fase"
              options={PHASE_OPTIONS.filter((p) => p.value !== 'grupos')}
              value={form.phase}
              onChange={(e) => setForm((f) => ({ ...f, phase: e.target.value }))}
            />
          )}

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
                Locais (quadras/ginásios)
              </label>
              <Button type="button" variant="ghost" size="sm" icon={FiPlus} onClick={addLocation}>
                Adicionar local
              </Button>
            </div>
            <div className="flex flex-col gap-2">
              {locations.map((loc, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="flex-1">
                    <Input
                      placeholder={`Ex: Quadra ${index + 1}`}
                      value={loc}
                      onChange={(e) => updateLocation(index, e.target.value)}
                    />
                  </div>
                  {locations.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLocation(index)}
                      aria-label="Remover local"
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-slate-800"
                    >
                      <FiX size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              type="date"
              label="Data"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            />
            <Input
              type="time"
              label="Horário inicial"
              value={form.startTime}
              onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
            />
            <Input
              type="number"
              min={5}
              step={5}
              label="Intervalo (min)"
              value={form.intervalMinutes}
              onChange={(e) => setForm((f) => ({ ...f, intervalMinutes: e.target.value }))}
            />
          </div>

          <Button icon={FiShuffle} onClick={handleGenerateClick} disabled={!form.modalityId}>
            Gerar confrontos
          </Button>
        </Card>

        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-700 dark:text-slate-200">
              Equipes participantes
            </h2>
            {estimatedMatches > 0 && (
              <span className="text-xs font-medium text-primary-600 dark:text-primary-300">
                ~{estimatedMatches} confronto(s)
              </span>
            )}
          </div>

          {!form.modalityId ? (
            <p className="text-sm text-slate-400">Selecione uma modalidade para listar as equipes.</p>
          ) : teamsLoading ? (
            <Spinner label="Carregando equipes..." />
          ) : teams.length === 0 ? (
            <p className="text-sm text-slate-400">Esta modalidade ainda não possui equipes cadastradas.</p>
          ) : (
            <ul className="flex max-h-72 flex-col gap-1.5 overflow-y-auto pr-1">
              {teams.map((team) => (
                <li key={team.id}>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/60">
                    <input
                      type="checkbox"
                      checked={selectedTeamIds.includes(team.id)}
                      onChange={() => toggleTeam(team.id)}
                      className="h-4 w-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400"
                    />
                    <span className="text-sm text-slate-700 dark:text-slate-200">{team.name}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {result && (
        <Card className="flex flex-col gap-4">
          <h2 className="font-display text-sm font-semibold text-slate-700 dark:text-slate-200">
            Resultado da geração
          </h2>

          <div className="flex items-center gap-2 text-sm text-accent-600 dark:text-accent-300">
            <FiCheckCircle size={16} />
            {result.created.length} confronto(s) criado(s) com sucesso.
          </div>

          {result.byeTeamId && (
            <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
              <FiAlertTriangle size={16} />
              Número ímpar de equipes: uma equipe ficou sem confronto (avanço/posicionamento manual necessário).
            </div>
          )}

          {result.skipped.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-2 text-sm font-medium text-rose-600 dark:text-rose-400">
                <FiAlertTriangle size={16} />
                {result.skipped.length} confronto(s) não puderam ser criados:
              </p>
              <ul className="flex flex-col gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                {result.skipped.map((s, i) => (
                  <li key={i} className="rounded-lg bg-slate-50 px-3 py-2 dark:bg-surface-dark-elevated">
                    {s.location} — {s.time}: {s.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Link to="/admin/jogos">
            <Button variant="secondary" size="sm">
              Ver jogos gerados
            </Button>
          </Link>
        </Card>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmGenerate}
        loading={generating}
        title="Gerar confrontos"
        confirmLabel="Gerar"
        message={`Serão geradas aproximadamente ${estimatedMatches} partida(s) para ${selectedTeamIds.length} equipe(s), a partir de ${form.date ? form.date.split('-').reverse().join('/') : ''} às ${form.startTime}. Deseja continuar?`}
      />
    </div>
  );
}
