const Team = require('../models/Team');
const Match = require('../models/Match');
const Modality = require('../models/Modality');
const HttpError = require('../utils/HttpError');

/**
 * Calcula a tabela de classificação de uma modalidade a partir dos jogos
 * já finalizados da fase de grupos ("grupos") — os jogos das fases
 * eliminatórias não contam para a classificação, apenas para o chaveamento
 * (Sprint 9).
 *
 * A classificação NUNCA é persistida: é sempre derivada dos jogos no
 * momento da consulta, conforme PROJECT_RULES.md, seção 3.5. Isso garante
 * que ela "atualiza sozinha" a cada novo placar lançado, sem sincronização manual.
 *
 * Critérios de desempate, nesta ordem:
 *   1. Pontos (vitória = 3, empate = 1, derrota = 0)
 *   2. Número de vitórias
 *   3. Saldo de gols
 *   4. Gols marcados
 *   5. Gols sofridos (menor é melhor)
 */
async function getStandings(modalityId) {
  if (!modalityId) throw new HttpError(400, 'A modalidade é obrigatória.');

  const modality = await Modality.findByPk(modalityId);
  if (!modality) throw new HttpError(404, 'Modalidade informada não existe.');

  const teams = await Team.findAll({ where: { modalityId }, attributes: ['id', 'name'] });

  const statsByTeam = new Map(
    teams.map((team) => [
      team.id,
      {
        teamId: team.id,
        teamName: team.name,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
      },
    ])
  );

  const finishedMatches = await Match.findAll({
    where: { modalityId, phase: 'grupos', status: 'finalizado' },
    attributes: ['teamAId', 'teamBId', 'scoreA', 'scoreB'],
  });

  for (const match of finishedMatches) {
    const statsA = statsByTeam.get(match.teamAId);
    const statsB = statsByTeam.get(match.teamBId);
    // Times que já foram removidos (ou de outra modalidade por inconsistência) são ignorados.
    if (!statsA || !statsB) continue;
    if (match.scoreA === null || match.scoreB === null) continue;

    statsA.played += 1;
    statsB.played += 1;
    statsA.goalsFor += match.scoreA;
    statsA.goalsAgainst += match.scoreB;
    statsB.goalsFor += match.scoreB;
    statsB.goalsAgainst += match.scoreA;

    if (match.scoreA > match.scoreB) {
      statsA.wins += 1;
      statsA.points += 3;
      statsB.losses += 1;
    } else if (match.scoreA < match.scoreB) {
      statsB.wins += 1;
      statsB.points += 3;
      statsA.losses += 1;
    } else {
      statsA.draws += 1;
      statsB.draws += 1;
      statsA.points += 1;
      statsB.points += 1;
    }
  }

  const standings = Array.from(statsByTeam.values()).map((s) => ({
    ...s,
    goalDifference: s.goalsFor - s.goalsAgainst,
  }));

  standings.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    if (a.goalsAgainst !== b.goalsAgainst) return a.goalsAgainst - b.goalsAgainst; // menos sofridos é melhor
    return a.teamName.localeCompare(b.teamName); // desempate final: alfabético (estabilidade/legibilidade)
  });

  standings.forEach((row, index) => {
    row.position = index + 1;
  });

  return {
    modality: { id: modality.id, name: modality.name, category: modality.category, gender: modality.gender },
    standings,
  };
}

module.exports = { getStandings };
