const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

/**
 * Modalidade esportiva (ex: Futsal, Vôlei, Handebol).
 * Regras de negócio: ver PROJECT_RULES.md, seção 3.2.
 */
class Modality extends Model {
  static associate(models) {
    Modality.hasMany(models.Team, { foreignKey: 'modalityId', as: 'teams' });
  }
}

Modality.init(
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
    category: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { notEmpty: true },
    },
    gender: {
      type: DataTypes.ENUM('masculino', 'feminino', 'misto'),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'Modality',
    tableName: 'modalities',
  }
);

module.exports = Modality;
