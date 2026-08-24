/**
 * Funções puras de geração de confrontos. Isoladas do Sequelize para
 * facilitar testes e reuso (ex: futura pré-visualização no frontend).
 */

/**
 * Gera as rodadas de um "todos contra todos" (round-robin) usando o método
 * do círculo: cada rodada tem o maior número possível de partidas simultâneas
 * sem repetir equipe, e cada equipe enfrenta todas as outras exatamente uma vez.
 *
 * Se o número de equipes for ímpar, uma equipe fica de fora ("bye") em cada rodada.
 *
 * @param {Array<number|string>} teamIds
 * @returns {Array<Array<[id, id]>>} lista de rodadas, cada uma com pares [teamA, teamB]
 */
function generateRoundRobinRounds(teamIds) {
  if (teamIds.length < 2) return [];

  const teams = [...teamIds];
  if (teams.length % 2 !== 0) teams.push(null); // marcador de "bye"

  const n = teams.length;
  const totalRounds = n - 1;
  const half = n / 2;
  const rounds = [];

  let arr = [...teams];
  for (let r = 0; r < totalRounds; r++) {
    const roundPairs = [];
    for (let i = 0; i < half; i++) {
      const teamA = arr[i];
      const teamB = arr[n - 1 - i];
      if (teamA !== null && teamB !== null) roundPairs.push([teamA, teamB]);
    }
    rounds.push(roundPairs);

    // Rotaciona mantendo o primeiro elemento fixo (método do círculo).
    const fixed = arr[0];
    const rest = arr.slice(1);
    rest.unshift(rest.pop());
    arr = [fixed, ...rest];
  }

  return rounds;
}

/**
 * Sorteia pares de equipes para uma fase eliminatória (embaralhamento aleatório).
 * Se o número de equipes for ímpar, a última equipe sorteada fica sem par
 * (deve avançar automaticamente / ser posicionada manualmente pelo administrador).
 *
 * @param {Array<number|string>} teamIds
 * @returns {{ pairs: Array<[id, id]>, bye: id|null }}
 */
function generateEliminationPairs(teamIds) {
  const shuffled = [...teamIds];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const pairs = [];
  for (let i = 0; i + 1 < shuffled.length; i += 2) {
    pairs.push([shuffled[i], shuffled[i + 1]]);
  }

  const bye = shuffled.length % 2 !== 0 ? shuffled[shuffled.length - 1] : null;

  return { pairs: [pairs], bye }; // envolvido em uma única "rodada" para reaproveitar o agendamento
}

/**
 * Soma minutos a um horário no formato "HH:MM", retornando também no formato "HH:MM".
 * Ultrapassar as 24h "roda" o relógio (não há necessidade de virar o dia neste contexto).
 */
function addMinutesToTime(time, minutesToAdd) {
  const [h, m] = time.split(':').map(Number);
  const total = (h * 60 + m + minutesToAdd) % (24 * 60);
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Distribui as rodadas de pares em locais e horários, sem conflitos por construção:
 * dentro de uma rodada, cada partida usa um local diferente (ciclando pela lista de
 * locais); ao esgotar os locais disponíveis dentro da mesma rodada, avança-se para
 * o próximo horário. Rodadas seguintes começam sempre em um novo horário.
 *
 * @param {Array<Array<[id, id]>>} rounds
 * @param {string[]} locations
 * @param {string} startTime - "HH:MM"
 * @param {number} intervalMinutes
 * @returns {Array<{ teamAId, teamBId, location, time }>}
 */
function scheduleRounds(rounds, locations, startTime, intervalMinutes) {
  const scheduled = [];
  let slotIndex = 0; // cada slot = um horário; avança a cada "onda" de partidas simultâneas

  for (const round of rounds) {
    for (let i = 0; i < round.length; i += locations.length) {
      const wave = round.slice(i, i + locations.length);
      const time = addMinutesToTime(startTime, slotIndex * intervalMinutes);

      wave.forEach(([teamAId, teamBId], idx) => {
        scheduled.push({ teamAId, teamBId, location: locations[idx], time });
      });

      slotIndex += 1;
    }
  }

  return scheduled;
}

module.exports = { generateRoundRobinRounds, generateEliminationPairs, addMinutesToTime, scheduleRounds };
