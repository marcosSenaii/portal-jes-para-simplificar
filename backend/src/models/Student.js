const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

/**
 * Aluno vinculado a uma equipe.
 * Regras de negócio: ver PROJECT_RULES.md, seção 3.3.
 */
class Student extends Model {
  static associate(models) {
    Student.belongsTo(models.Team, { foreignKey: 'teamId', as: 'team' });
  }
}

Student.init(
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
    number: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    classroom: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    photo: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    teamId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'Student',
    tableName: 'students',
  }
);

module.exports = Student;
