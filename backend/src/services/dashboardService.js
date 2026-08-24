const { Op } = require('sequelize');
const Modality = require('../models/Modality');
const Team = require('../models/Team');
const Match = require('../models/Match');

const RECENT_DAYS = 14;
const RECENT_ACTIVITY_LIMIT = 8;

function formatDateLabel(dateStr) {
  const [, month, day] = dateStr.split('-');
  return `${day}/${month}`;
}

/**
 * Contagem de indicadores gerais para os cards do topo do Dashboard.
 */
async function getCounters() {
  const [modalitiesCount, teamsCount, matchesFinished, matchesPending, matchesInProgress] = await Promise.all([
    Modality.count(),
    Team.count(),
    Match.count({ where: { status: 'finalizado' } }),
    Match.count({ where: { status: 'agendado' } }),
    Match.count({ where: { status: 'em_andamento' } }),
  ]);

  return { modalitiesCount, teamsCount, matchesFinished, matchesPending, matchesInProgress };
}

/**
 * Jogos e equipes por modalidade (usado nos dois primeiros gráficos).
 * Consulta uma contagem por modalidade em vez de GROUP BY para evitar
 * incompatibilidades com o modo ONLY_FULL_GROUP_BY do MySQL.
 */
async function getCountsByModality() {
  const modalities = await Modality.findAll({ attributes: ['id', 'name'], order: [['name', 'ASC']] });

  const rows = await Promise.all(
    modalities.map(async (modality) => {
      const [matchesCount, teamsCount] = await Promise.all([
        Match.count({ where: { modalityId: modality.id } }),
        Team.count({ where: { modalityId: modality.id } }),
      ]);
      return { modalityId: modality.id, modalityName: modality.name, matchesCount, teamsCount };
    })
  );

  return rows;
}

/**
 * Partidas finalizadas por dia, nos últimos `RECENT_DAYS` dias com jogo registrado.
 */
async function getMatchesByDay() {
  const matches = await Match.findAll({
    where: { status: 'finalizado' },
    attributes: ['date'],
  });

  const countByDate = new Map();
  matches.forEach((m) => {
    countByDate.set(m.date, (countByDate.get(m.date) || 0) + 1);
  });

  const sortedDates = Array.from(countByDate.keys()).sort();
  const lastDates = sortedDates.slice(-RECENT_DAYS);

  return lastDates.map((date) => ({ date, label: formatDateLabel(date), count: countByDate.get(date) }));
}

/**
 * Feed simples de atividades recentes: combina os jogos mais recentemente
 * atualizados (placar/status) com as equipes e modalidades mais recentemente
 * cadastradas. Não há uma tabela de auditoria dedicada — este feed é
 * derivado dos próprios registros (createdAt/updatedAt).
 */
async function getRecentActivity() {
  const [recentMatches, recentTeams, recentModalities] = await Promise.all([
    Match.findAll({
      where: { status: { [Op.in]: ['em_andamento', 'finalizado'] } },
      include: [
        { model: Modality, as: 'modality', attributes: ['name'] },
        { model: Team, as: 'teamA', attributes: ['name'] },
        { model: Team, as: 'teamB', attributes: ['name'] },
      ],
      order: [['updatedAt', 'DESC']],
      limit: 5,
    }),
    Team.findAll({
      include: [{ model: Modality, as: 'modality', attributes: ['name'] }],
      order: [['createdAt', 'DESC']],
      limit: 3,
    }),
    Modality.findAll({ order: [['createdAt', 'DESC']], limit: 2 }),
  ]);

  const events = [];

  recentMatches.forEach((m) => {
    events.push({
      timestamp: m.updatedAt,
      message:
        m.status === 'finalizado'
          ? `Placar registrado: ${m.teamA?.name} ${m.scoreA} × ${m.scoreB} ${m.teamB?.name} (${m.modality?.name})`
          : `Partida em andamento: ${m.teamA?.name} × ${m.teamB?.name} (${m.modality?.name})`,
    });
  });

  recentTeams.forEach((t) => {
    events.push({
      timestamp: t.createdAt,
      message: `Nova equipe cadastrada: ${t.name} (${t.modality?.name})`,
    });
  });

  recentModalities.forEach((mod) => {
    events.push({ timestamp: mod.createdAt, message: `Nova modalidade cadastrada: ${mod.name}` });
  });

  return events
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, RECENT_ACTIVITY_LIMIT);
}

async function getDashboard() {
  const [counters, countsByModality, matchesByDay, recentActivity] = await Promise.all([
    getCounters(),
    getCountsByModality(),
    getMatchesByDay(),
    getRecentActivity(),
  ]);

  return { counters, countsByModality, matchesByDay, recentActivity };
}

module.exports = { getDashboard };
