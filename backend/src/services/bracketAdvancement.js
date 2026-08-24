const { Op } = require('sequelize');
const Match = require('./../models/Match');

/**
 * Avanço automático de vencedores no chaveamento (Sprint 9).
 *
 * Regra (PROJECT_RULES.md, seção 3.6): o vencedor de cada confronto avança
 * automaticamente para a fase seguinte. Como os jogos de uma fase são
 * pareados por `bracketPosition` (0, 1, 2, 3, ...), os vencedores das
 * posições 0 e 1 se enfrentam na posição 0 da fase seguinte, os das
 * posições 2 e 3 na posição 1, e assim por diante.
 *
 * Este módulo é standalone (não depende de matchService) para evitar
 * dependência circular, já que é chamado a partir de matchService.updateScore.
 */

const PHASE_ORDER = ['oitavas', 'quartas', 'semifinal', 'final'];

function nextPhaseOf(phase) {
  const index = PHASE_ORDER.indexOf(phase);
  if (index === -1 || index === PHASE_ORDER.length - 1) return null;
  return PHASE_ORDER[index + 1];
}

function winnerOf(match) {
  if (match.status !== 'finalizado') return null;
  if (match.scoreA === null || match.scoreB === null) return null;
  if (match.scoreA === match.scoreB) return null; // empate: sem vencedor automático (resolução manual)
  return match.scoreA > match.scoreB ? match.teamAId : match.teamBId;
}

/**
 * Tenta avançar o vencedor de `match` para a fase seguinte. Não lança erros:
 * qualquer impedimento (fase sem sequência, empate, par ainda incompleto,
 * conflito de agenda ao criar o próximo jogo) apenas resulta em não-avanço,
 * já que isso não deve impedir o registro do placar em si.
 *
 * @returns {{ advanced: boolean, reason?: string, nextMatchId?: number }}
 */
async function tryAdvanceWinner(match) {
  if (match.phase === 'grupos' || match.bracketPosition === null || match.bracketPosition === undefined) {
    return { advanced: false, reason: 'not_applicable' };
  }

  const nextPhase = nextPhaseOf(match.phase);
  if (!nextPhase) {
    return { advanced: false, reason: 'final_phase' };
  }

  const winnerTeamId = winnerOf(match);
  if (!winnerTeamId) {
    return { advanced: false, reason: 'no_winner_yet' };
  }

  // Encontra o "irmão" de par: posições 0↔1, 2↔3, 4↔5, ...
  const siblingPosition = match.bracketPosition % 2 === 0 ? match.bracketPosition + 1 : match.bracketPosition - 1;
  const nextBracketPosition = Math.floor(match.bracketPosition / 2);

  const sibling = await Match.findOne({
    where: { modalityId: match.modalityId, phase: match.phase, bracketPosition: siblingPosition },
  });

  if (!sibling) {
    return { advanced: false, reason: 'sibling_missing' }; // fase com número ímpar de jogos (bye)
  }

  const siblingWinnerId = winnerOf(sibling);
  if (!siblingWinnerId) {
    return { advanced: false, reason: 'sibling_not_finished' };
  }

  // Já existe o jogo da próxima fase para este par? Atualiza os times em vez de duplicar.
  const existingNext = await Match.findOne({
    where: { modalityId: match.modalityId, phase: nextPhase, bracketPosition: nextBracketPosition },
  });

  const [teamAId, teamBId] =
    match.bracketPosition < siblingPosition ? [winnerTeamId, siblingWinnerId] : [siblingWinnerId, winnerTeamId];

  if (existingNext) {
    if (existingNext.teamAId === teamAId && existingNext.teamBId === teamBId) {
      return { advanced: false, reason: 'already_advanced', nextMatchId: existingNext.id };
    }
    // Times mudaram (ex: correção de placar de uma fase anterior) — apenas
    // realinha se o jogo seguinte ainda não foi disputado.
    if (existingNext.status === 'agendado') {
      await existingNext.update({ teamAId, teamBId });
      return { advanced: true, nextMatchId: existingNext.id };
    }
    return { advanced: false, reason: 'next_match_already_started' };
  }

  // Cria o jogo da fase seguinte reaproveitando local/data de uma das partidas
  // que o originaram (o administrador pode ajustar depois pela tela de Jogos).
  const referenceMatch = new Date(`${match.date}T${match.time}`) >= new Date(`${sibling.date}T${sibling.time}`)
    ? match
    : sibling;

  try {
    const conflict = await Match.findOne({
      where: {
        location: referenceMatch.location,
        date: referenceMatch.date,
        time: referenceMatch.time,
        id: { [Op.ne]: referenceMatch.id },
      },
    });
    if (conflict) {
      return { advanced: false, reason: 'schedule_conflict' };
    }

    const created = await Match.create({
      modalityId: match.modalityId,
      teamAId,
      teamBId,
      location: referenceMatch.location,
      date: referenceMatch.date,
      time: referenceMatch.time,
      phase: nextPhase,
      status: 'agendado',
      bracketPosition: nextBracketPosition,
    });

    return { advanced: true, nextMatchId: created.id };
  } catch {
    return { advanced: false, reason: 'creation_failed' };
  }
}

module.exports = { tryAdvanceWinner, nextPhaseOf, winnerOf, PHASE_ORDER };
