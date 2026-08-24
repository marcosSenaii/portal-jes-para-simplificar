const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

/**
 * Jogo/Partida entre duas equipes de uma modalidade.
 * Regras de negócio: ver PROJECT_RULES.md, seção 3.4.
 */
class Match extends Model {
  static associate(models) {
    Match.belongsTo(models.Modality, { foreignKey: 'modalityId', as: 'modality' });
    Match.belongsTo(models.Team, { foreignKey: 'teamAId', as: 'teamA' });
    Match.belongsTo(models.Team, { foreignKey: 'teamBId', as: 'teamB' });
  }
}

Match.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    modalityId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    teamAId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    teamBId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    location: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { notEmpty: true },
    },
    date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    time: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    phase: {
      type: DataTypes.ENUM('grupos', 'oitavas', 'quartas', 'semifinal', 'final'),
      allowNull: false,
      defaultValue: 'grupos',
    },
    status: {
      type: DataTypes.ENUM('agendado', 'em_andamento', 'finalizado'),
      allowNull: false,
      defaultValue: 'agendado',
    },
    scoreA: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
    },
    scoreB: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
    },
    bracketPosition: {
      // Posição do jogo dentro do chaveamento da sua fase (0-indexado).
      // Usado para parear vencedores automaticamente na fase seguinte
      // (ver services/bracketAdvancement.js). Nulo para jogos da fase "grupos".
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
    },
  },
  {
    sequelize,
    modelName: 'Match',
    tableName: 'matches',
  }
);

module.exports = Match;
