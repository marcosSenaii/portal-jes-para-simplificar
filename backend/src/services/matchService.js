const { Op } = require('sequelize');
const Match = require('../models/Match');
const Team = require('../models/Team');
const Modality = require('../models/Modality');
const HttpError = require('../utils/HttpError');
const { generateRoundRobinRounds, generateEliminationPairs, scheduleRounds } = require('./bracketGenerator');
const { tryAdvanceWinner } = require('./bracketAdvancement');

const PHASES = ['grupos', 'oitavas', 'quartas', 'semifinal', 'final'];
const STATUSES = ['agendado', 'em_andamento', 'finalizado'];
const SORTABLE_FIELDS = ['date', 'time', 'createdAt'];

const TEAM_ATTRS = ['id', 'name', 'coachName', 'modalityId'];
const INCLUDES = [
  { model: Modality, as: 'modality', attributes: ['id', 'name', 'category', 'gender'] },
  { model: Team, as: 'teamA', attributes: TEAM_ATTRS },
  { model: Team, as: 'teamB', attributes: TEAM_ATTRS },
];

function validateRequiredFields({ modalityId, teamAId, teamBId, location, date, time }, { partial = false } = {}) {
  const required = { modalityId, teamAId, teamBId, location, date, time };
  Object.entries(required).forEach(([field, value]) => {
    if (partial && value === undefined) return;
    if (value === undefined || value === null || value === '') {
      throw new HttpError(400, `O campo "${field}" é obrigatório.`);
    }
  });
}

function validatePhaseAndStatus({ phase, status }) {
  if (phase !== undefined && !PHASES.includes(phase)) {
    throw new HttpError(400, `Fase inválida. Use uma das seguintes: ${PHASES.join(', ')}.`);
  }
  if (status !== undefined && !STATUSES.includes(status)) {
    throw new HttpError(400, `Status inválido. Use um dos seguintes: ${STATUSES.join(', ')}.`);
  }
}

/**
 * Garante que: as equipes existem, pertencem à modalidade informada,
 * e não são a mesma equipe (regra: equipe não pode jogar contra si mesma).
 */
async function assertTeamsValid(modalityId, teamAId, teamBId) {
  if (String(teamAId) === String(teamBId)) {
    throw new HttpError(400, 'Uma equipe não pode jogar contra si mesma.');
  }

  const [teamA, teamB] = await Promise.all([Team.findByPk(teamAId), Team.findByPk(teamBId)]);
  if (!teamA) throw new HttpError(404, 'Equipe A não encontrada.');
  if (!teamB) throw new HttpError(404, 'Equipe B não encontrada.');

  if (Number(teamA.modalityId) !== Number(modalityId) || Number(teamB.modalityId) !== Number(modalityId)) {
    throw new HttpError(400, 'As equipes selecionadas devem pertencer à modalidade do jogo.');
  }
}

/**
 * Regra: não permitir duas partidas no mesmo local, data e horário
 * (conflito de quadra/ginásio).
 */
async function assertNoLocationConflict({ location, date, time }, excludeId) {
  const where = { location, date, time };
  if (excludeId) where.id = { [Op.ne]: excludeId };

  const conflict = await Match.findOne({ where });
  if (conflict) {
    throw new HttpError(409, 'Já existe uma partida agendada neste local, nesta data e horário.');
  }
}

/**
 * Regra: não permitir partidas duplicadas — mesmas equipes (em qualquer ordem),
 * mesma modalidade, mesma fase e mesma data.
 */
async function assertNoDuplicateMatch({ modalityId, teamAId, teamBId, phase, date }, excludeId) {
  const where = {
    modalityId,
    phase,
    date,
    [Op.or]: [
      { teamAId, teamBId },
      { teamAId: teamBId, teamBId: teamAId },
    ],
  };
  if (excludeId) where.id = { [Op.ne]: excludeId };

  const duplicate = await Match.findOne({ where });
  if (duplicate) {
    throw new HttpError(409, 'Já existe uma partida cadastrada entre essas equipes, nesta fase e data.');
  }
}

/**
 * Lista jogos com filtros, ordenação e paginação.
 * Query params aceitos: modalityId, teamId (equipe A ou B), status, phase, date, sortBy, order, page, limit.
 */
async function list(query = {}) {
  const {
    modalityId,
    teamId,
    status,
    phase,
    date,
    sortBy = 'date',
    order = 'ASC',
    page = 1,
    limit = 10,
  } = query;

  const where = {};
  if (modalityId) where.modalityId = modalityId;
  if (status && STATUSES.includes(status)) where.status = status;
  if (phase && PHASES.includes(phase)) where.phase = phase;
  if (date) where.date = date;
  if (teamId) where[Op.or] = [{ teamAId: teamId }, { teamBId: teamId }];

  const safeSortBy = SORTABLE_FIELDS.includes(sortBy) ? sortBy : 'date';
  const safeOrder = String(order).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  const { rows, count } = await Match.findAndCountAll({
    where,
    include: INCLUDES,
    order: [
      [safeSortBy, safeOrder],
      ['time', safeOrder],
    ],
    limit: safeLimit,
    offset,
    distinct: true,
  });

  return {
    items: rows,
    pagination: {
      total: count,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(Math.ceil(count / safeLimit), 1),
    },
  };
}

async function getById(id) {
  const match = await Match.findByPk(id, { include: INCLUDES });
  if (!match) throw new HttpError(404, 'Jogo não encontrado.');
  return match;
}

async function create(payload) {
  const { modalityId, teamAId, teamBId, location, date, time, phase = 'grupos', status = 'agendado' } = payload;

  validateRequiredFields({ modalityId, teamAId, teamBId, location, date, time });
  validatePhaseAndStatus({ phase, status });

  const modality = await Modality.findByPk(modalityId);
  if (!modality) throw new HttpError(404, 'Modalidade informada não existe.');

  await assertTeamsValid(modalityId, teamAId, teamBId);
  await assertNoLocationConflict({ location, date, time });
  await assertNoDuplicateMatch({ modalityId, teamAId, teamBId, phase, date });

  // Jogos de fases eliminatórias recebem uma posição sequencial no chaveamento
  // daquela fase (0, 1, 2, ...), usada para parear vencedores automaticamente
  // na fase seguinte (ver bracketAdvancement.js). Jogos "grupos" não têm chaveamento.
  let bracketPosition = payload.bracketPosition;
  if (bracketPosition === undefined && phase !== 'grupos') {
    bracketPosition = await Match.count({ where: { modalityId, phase } });
  }

  const match = await Match.create({
    modalityId,
    teamAId,
    teamBId,
    location: location.trim(),
    date,
    time,
    phase,
    status,
    bracketPosition: bracketPosition ?? null,
  });

  return getById(match.id);
}

async function update(id, payload) {
  const match = await Match.findByPk(id);
  if (!match) throw new HttpError(404, 'Jogo não encontrado.');

  validateRequiredFields(payload, { partial: true });
  validatePhaseAndStatus(payload);

  // Monta o estado "final" (existente + alterações) para revalidar as regras por completo.
  const merged = {
    modalityId: payload.modalityId ?? match.modalityId,
    teamAId: payload.teamAId ?? match.teamAId,
    teamBId: payload.teamBId ?? match.teamBId,
    location: payload.location ?? match.location,
    date: payload.date ?? match.date,
    time: payload.time ?? match.time,
    phase: payload.phase ?? match.phase,
  };

  const modality = await Modality.findByPk(merged.modalityId);
  if (!modality) throw new HttpError(404, 'Modalidade informada não existe.');

  await assertTeamsValid(merged.modalityId, merged.teamAId, merged.teamBId);
  await assertNoLocationConflict(merged, id);
  await assertNoDuplicateMatch(merged, id);

  await match.update({
    modalityId: merged.modalityId,
    teamAId: merged.teamAId,
    teamBId: merged.teamBId,
    location: merged.location.trim(),
    date: merged.date,
    time: merged.time,
    phase: merged.phase,
    ...(payload.status !== undefined ? { status: payload.status } : {}),
    ...(payload.scoreA !== undefined ? { scoreA: payload.scoreA } : {}),
    ...(payload.scoreB !== undefined ? { scoreB: payload.scoreB } : {}),
  });

  return getById(id);
}

async function remove(id) {
  const match = await Match.findByPk(id);
  if (!match) throw new HttpError(404, 'Jogo não encontrado.');
  await match.destroy();
}

const GENERATION_TYPES = ['grupos', 'eliminatoria'];

/**
 * Gera confrontos automaticamente para uma modalidade:
 * - "grupos": todos contra todos (round-robin), fase "grupos".
 * - "eliminatoria": sorteio de pares para a fase eliminatória informada.
 *
 * As partidas são distribuídas pelos locais/horários informados, já sem
 * conflitos entre si por construção. Cada partida ainda passa pela validação
 * completa de `create()` (equipes, duplicidade, conflito com jogos já
 * existentes no banco) — se uma partida específica for rejeitada, ela entra
 * na lista `skipped` e a geração continua para as demais.
 */
async function generateMatches(payload) {
  const {
    modalityId,
    type = 'grupos',
    teamIds,
    locations,
    date,
    startTime,
    intervalMinutes = 30,
    phase,
  } = payload;

  if (!modalityId) throw new HttpError(400, 'A modalidade é obrigatória.');
  if (!GENERATION_TYPES.includes(type)) {
    throw new HttpError(400, `Tipo inválido. Use um dos seguintes: ${GENERATION_TYPES.join(', ')}.`);
  }
  if (!Array.isArray(locations) || locations.length === 0) {
    throw new HttpError(400, 'Informe ao menos um local (quadra/ginásio).');
  }
  if (!date) throw new HttpError(400, 'A data é obrigatória.');
  if (!startTime) throw new HttpError(400, 'O horário inicial é obrigatório.');

  const modality = await Modality.findByPk(modalityId);
  if (!modality) throw new HttpError(404, 'Modalidade informada não existe.');

  let selectedTeamIds = teamIds;
  if (!selectedTeamIds || selectedTeamIds.length === 0) {
    const allTeams = await Team.findAll({ where: { modalityId }, attributes: ['id'] });
    selectedTeamIds = allTeams.map((t) => t.id);
  }

  if (selectedTeamIds.length < 2) {
    throw new HttpError(400, 'É necessário ao menos 2 equipes para gerar confrontos.');
  }

  const matchPhase = type === 'eliminatoria' ? phase || 'oitavas' : 'grupos';
  if (!PHASES.includes(matchPhase)) {
    throw new HttpError(400, `Fase inválida. Use uma das seguintes: ${PHASES.join(', ')}.`);
  }

  let rounds;
  let byeTeamId = null;

  if (type === 'grupos') {
    rounds = generateRoundRobinRounds(selectedTeamIds);
  } else {
    const { pairs, bye } = generateEliminationPairs(selectedTeamIds);
    rounds = pairs;
    byeTeamId = bye;
  }

  const scheduled = scheduleRounds(rounds, locations, startTime, intervalMinutes);

  const created = [];
  const skipped = [];

  for (const item of scheduled) {
    try {
      const match = await create({
        modalityId,
        teamAId: item.teamAId,
        teamBId: item.teamBId,
        location: item.location,
        date,
        time: item.time,
        phase: matchPhase,
      });
      created.push(match);
    } catch (err) {
      skipped.push({
        teamAId: item.teamAId,
        teamBId: item.teamBId,
        location: item.location,
        time: item.time,
        reason: err.message,
      });
    }
  }

  return { created, skipped, byeTeamId, totalGenerated: scheduled.length };
}

/**
 * Atualiza o placar e/ou o status de uma partida — endpoint enxuto usado
 * pela tela de "placar em tempo real" (Sprint 7), separado do PUT genérico
 * para permitir uma UX rápida (poucos campos, sem recarregar equipes/local).
 */
async function updateScore(id, { status, scoreA, scoreB }) {
  const match = await Match.findByPk(id);
  if (!match) throw new HttpError(404, 'Jogo não encontrado.');

  if (status !== undefined && !STATUSES.includes(status)) {
    throw new HttpError(400, `Status inválido. Use um dos seguintes: ${STATUSES.join(', ')}.`);
  }

  [scoreA, scoreB].forEach((score, idx) => {
    if (score === undefined || score === null) return;
    if (!Number.isInteger(score) || score < 0) {
      throw new HttpError(400, `O placar da equipe ${idx === 0 ? 'A' : 'B'} deve ser um número inteiro maior ou igual a 0.`);
    }
  });

  const finalStatus = status ?? match.status;
  const finalScoreA = scoreA !== undefined ? scoreA : match.scoreA;
  const finalScoreB = scoreB !== undefined ? scoreB : match.scoreB;

  if (finalStatus === 'finalizado' && (finalScoreA === null || finalScoreB === null)) {
    throw new HttpError(400, 'Informe o placar de ambas as equipes para finalizar a partida.');
  }

  await match.update({ status: finalStatus, scoreA: finalScoreA, scoreB: finalScoreB });

  // Fases eliminatórias: tenta avançar o vencedor automaticamente para a
  // fase seguinte (Sprint 9). Nunca deve derrubar a atualização do placar.
  let advancement = { advanced: false, reason: 'not_applicable' };
  if (finalStatus === 'finalizado' && match.phase !== 'grupos') {
    try {
      advancement = await tryAdvanceWinner(match);
    } catch {
      advancement = { advanced: false, reason: 'advancement_error' };
    }
  }

  // NOTA: classificação (Sprint 8), chaveamento (Sprint 9) e dashboard (Sprint 10)
  // são todos DERIVADOS dos jogos — não há estado duplicado para sincronizar aqui.
  // A "atualização em tempo real" nessas telas é obtida por elas consultarem
  // /api/jogos (e futuros endpoints derivados) via polling no frontend.
  const updatedMatch = await getById(id);
  return { match: updatedMatch, advancement };
}

module.exports = { list, getById, create, update, updateScore, remove, generateMatches, PHASES, STATUSES };
