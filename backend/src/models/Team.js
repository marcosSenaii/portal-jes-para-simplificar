const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

/**
 * Equipe participante de uma modalidade.
 * Regras de negócio: ver PROJECT_RULES.md, seção 3.3.
 */
class Team extends Model {
  static associate(models) {
    Team.belongsTo(models.Modality, { foreignKey: 'modalityId', as: 'modality' });
    Team.hasMany(models.Student, {
      foreignKey: 'teamId',
      as: 'students',
      onDelete: 'CASCADE',
      hooks: true,
    });
  }
}

Team.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { notEmpty: true },
    },
    modalityId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    coachName: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { notEmpty: true },
    },
  },
  {
    sequelize,
    modelName: 'Team',
    tableName: 'teams',
  }
);

module.exports = Team;
