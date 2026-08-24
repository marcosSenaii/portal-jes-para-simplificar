'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('mvps', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      student_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        // RESTRICT: preserva o histórico do Hall da Fama — não é possível
        // excluir um aluno (ou, em cascata, a equipe) que já foi eleito MVP.
        references: { model: 'students', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      modality_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'modalities', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      year: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      edition: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      justification: {
        type: Sequelize.TEXT,
        allowNull: true,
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

    // Um único MVP por modalidade em cada edição do JES.
    await queryInterface.addConstraint('mvps', {
      fields: ['modality_id', 'edition'],
      type: 'unique',
      name: 'unique_mvp_per_modality_edition',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('mvps');
  },
};
