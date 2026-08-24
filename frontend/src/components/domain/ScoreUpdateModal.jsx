import { useEffect, useState } from 'react';
import { FiMinus, FiPlus } from 'react-icons/fi';
import Modal from '../ui/Modal.jsx';
import Button from '../ui/Button.jsx';
import { STATUS_OPTIONS, STATUS_LABEL } from '../../utils/constants.js';

function ScoreStepper({ label, value, onChange }) {
  return (
    <div className="flex flex-1 flex-col items-center gap-2 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
      <span className="max-w-full truncate text-xs font-medium text-slate-500 dark:text-slate-400">
        {label}
      </span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, value - 1))}
          aria-label={`Diminuir placar de ${label}`}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          <FiMinus size={14} />
        </button>
        <span className="w-10 text-center font-display text-2xl font-bold text-slate-800 dark:text-white">
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(value + 1)}
          aria-label={`Aumentar placar de ${label}`}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-primary-400 text-primary-600 transition hover:bg-primary-50 dark:text-primary-300 dark:hover:bg-primary-500/10"
        >
          <FiPlus size={14} />
        </button>
      </div>
    </div>
  );
}

/**
 * Modal enxuto para a atualização de placar em tempo real (Sprint 7).
 * Separado do modal de edição completa do jogo (Sprint 5) para permitir
 * uma UX rápida durante a partida: poucos cliques, sem tocar em
 * equipes/local/data.
 */
export default function ScoreUpdateModal({ match, open, onClose, onSave, saving }) {
  const [status, setStatus] = useState('agendado');
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);

  useEffect(() => {
    if (match) {
      setStatus(match.status);
      setScoreA(match.scoreA ?? 0);
      setScoreB(match.scoreB ?? 0);
    }
  }, [match]);

  if (!match) return null;

  function handleSave() {
    onSave({ status, scoreA, scoreB });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Atualizar placar"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={handleSave} loading={saving}>
            Salvar
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="text-center">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            {match.modality?.name}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ScoreStepper label={match.teamA?.name} value={scoreA} onChange={setScoreA} />
          <span className="font-display text-sm font-semibold text-slate-300 dark:text-slate-600">×</span>
          <ScoreStepper label={match.teamB?.name} value={scoreB} onChange={setScoreB} />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Situação da partida
          </label>
          <div className="grid grid-cols-3 gap-2">
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatus(opt.value)}
                className={`rounded-xl border px-2 py-2 text-xs font-medium transition ${
                  status === opt.value
                    ? 'border-primary-500 bg-primary-500/10 text-primary-600 dark:text-primary-300'
                    : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                }`}
              >
                {STATUS_LABEL[opt.value]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
