/**
 * Constantes de domínio compartilhadas entre páginas/formulários.
 * Mantidas em sincronia com PROJECT_RULES.md.
 */
export const GENDER_OPTIONS = [
  { value: 'masculino', label: 'Masculino' },
  { value: 'feminino', label: 'Feminino' },
  { value: 'misto', label: 'Misto' },
];

export const GENDER_BADGE_VARIANT = {
  masculino: 'scheduled',
  feminino: 'success',
  misto: 'warning',
};

export const PHASE_OPTIONS = [
  { value: 'grupos', label: 'Fase de grupos' },
  { value: 'oitavas', label: 'Oitavas de final' },
  { value: 'quartas', label: 'Quartas de final' },
  { value: 'semifinal', label: 'Semifinal' },
  { value: 'final', label: 'Final' },
];

export const STATUS_OPTIONS = [
  { value: 'agendado', label: 'Agendado' },
  { value: 'em_andamento', label: 'Em andamento' },
  { value: 'finalizado', label: 'Finalizado' },
];

export const STATUS_LABEL = {
  agendado: 'Agendado',
  em_andamento: 'Em andamento',
  finalizado: 'Finalizado',
};

export const STATUS_BADGE_VARIANT = {
  agendado: 'scheduled',
  em_andamento: 'live',
  finalizado: 'finished',
};

export const GENERATION_TYPE_OPTIONS = [
  { value: 'grupos', label: 'Fase de grupos (todos contra todos)' },
  { value: 'eliminatoria', label: 'Eliminatória (sorteio de confrontos)' },
];
