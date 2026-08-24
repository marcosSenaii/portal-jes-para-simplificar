const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

/**
 * MVP (Most Valuable Player) eleito para uma modalidade em uma edição do JES.
 * Regras de negócio: ver PROJECT_RULES.md, seção 3.7.
 */
class Mvp extends Model {
  static associate(models) {
    Mvp.belongsTo(models.Student, { foreignKey: 'studentId', as: 'student' });
    Mvp.belongsTo(models.Modality, { foreignKey: 'modalityId', as: 'modality' });
  }
}

Mvp.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    studentId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    modalityId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    year: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    edition: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { notEmpty: true },
    },
    justification: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'Mvp',
    tableName: 'mvps',
  }
);

module.exports = Mvp;
