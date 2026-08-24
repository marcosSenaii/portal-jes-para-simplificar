const { Op } = require('sequelize');
const Modality = require('../models/Modality');
const Team = require('../models/Team');

const RESULTS_PER_DOMAIN = 5;
const MIN_QUERY_LENGTH = 2;

/**
 * Busca global (Sprint 14).
 *
 * Escopo: cruza dois domínios com um campo de nome simples e significativo
 * por si só — Modalidades e Equipes. Jogos ficaram de fora de propósito:
 * uma "partida" não tem um nome próprio (é "Equipe A × Equipe B"), então
 * buscar jogos por texto exigiria juntar nomes de equipes primeiro —
 * melhor deixar isso para os filtros já existentes na tela de Jogos
 * (modalidade/status), que já resolvem esse caso. Ver PROJECT_RULES.md,
 * seção 3.10, para mais detalhes da decisão.
 *
 * (O Mapa da Escola era um terceiro domínio aqui, removido a pedido do
 * usuário junto com toda a funcionalidade de mapa — ver PROJECT_RULES.md
 * e HANDOFF.md para o histórico dessa remoção.)
 */
async function search(query = '') {
  const term = query.trim();
  if (term.length < MIN_QUERY_LENGTH) {
    return { modalidades: [], equipes: [] };
  }

  const like = { [Op.like]: `%${term}%` };

  const [modalidades, equipes] = await Promise.all([
    Modality.findAll({
      where: { name: like },
      limit: RESULTS_PER_DOMAIN,
      order: [['name', 'ASC']],
    }),
    Team.findAll({
      where: { name: like },
      limit: RESULTS_PER_DOMAIN,
      order: [['name', 'ASC']],
      include: [{ association: 'modality', attributes: ['id', 'name'] }],
    }),
  ]);

  return {
    modalidades: modalidades.map((m) => ({ id: m.id, name: m.name, category: m.category })),
    equipes: equipes.map((t) => ({ id: t.id, name: t.name, modalityName: t.modality?.name || null })),
  };
}

module.exports = { search };
