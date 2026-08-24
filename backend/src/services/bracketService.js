const Match = require('../models/Match');
const Team = require('../models/Team');
const Modality = require('../models/Modality');
const HttpError = require('../utils/HttpError');
const { winnerOf, PHASE_ORDER } = require('./bracketAdvancement');

const TEAM_ATTRS = ['id', 'name'];
const INCLUDES = [
  { model: Team, as: 'teamA', attributes: TEAM_ATTRS },
  { model: Team, as: 'teamB', attributes: TEAM_ATTRS },
];

/**
 * Monta o chaveamento completo de uma modalidade: os jogos de cada fase
 * eliminatória, ordenados por posição no chaveamento, com o vencedor de
 * cada confronto já calculado (para o frontend desenhar as linhas de
 * conexão e destacar quem avançou).
 */
async function getBracket(modalityId) {
  if (!modalityId) throw new HttpError(400, 'A modalidade é obrigatória.');

  const modality = await Modality.findByPk(modalityId);
  if (!modality) throw new HttpError(404, 'Modalidade informada não existe.');

  const matches = await Match.findAll({
    where: { modalityId, phase: PHASE_ORDER },
    include: INCLUDES,
    order: [['bracketPosition', 'ASC']],
  });

  const phases = {};
  PHASE_ORDER.forEach((phase) => {
    phases[phase] = matches
      .filter((m) => m.phase === phase)
      .map((m) => ({
        id: m.id,
        bracketPosition: m.bracketPosition,
        teamA: m.teamA,
        teamB: m.teamB,
        scoreA: m.scoreA,
        scoreB: m.scoreB,
        status: m.status,
        location: m.location,
        date: m.date,
        time: m.time,
        winnerTeamId: winnerOf(m),
      }));
  });

  const finalMatches = phases.final;
  const champion =
    finalMatches.length > 0 && finalMatches[0].winnerTeamId
      ? [finalMatches[0].teamA, finalMatches[0].teamB].find((t) => t?.id === finalMatches[0].winnerTeamId)
      : null;

  return {
    modality: { id: modality.id, name: modality.name, category: modality.category, gender: modality.gender },
    phases,
    champion: champion || null,
  };
}

module.exports = { getBracket };
