'use strict';

/**
 * Remove a tabela `locations` — a funcionalidade de Mapa da Escola
 * (Sprint 12) foi removida do projeto a pedido do usuário. Seguindo a
 * convenção do projeto de nunca editar uma migration já aplicada, esta é
 * uma nova migration que desfaz a `20260101000009-create-locations.js`,
 * em vez de apagar/editar aquele arquivo. Em um banco onde a migration
 * 000009 já rodou, isto remove a tabela; em uma instalação nova, a tabela
 * é criada e imediatamente removida ao rodar todas as migrations em
 * sequência — sem efeito colateral, apenas manutenção do histórico.
 */
module.exports = {
  async up(queryInterface) {
    await queryInterface.dropTable('locations');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.createTable('locations', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      type: {
        type: Sequelize.ENUM('quadra', 'ginasio', 'banheiro', 'bebedouro', 'hidratacao'),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      x: {
        type: Sequelize.FLOAT,
        allowNull: false,
      },
      y: {
        type: Sequelize.FLOAT,
        allowNull: false,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
    });
  },
};
