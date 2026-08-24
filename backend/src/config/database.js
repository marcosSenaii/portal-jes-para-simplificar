const { Sequelize } = require('sequelize');
const env = require('./env');

/**
 * Instância única do Sequelize, configurada para MySQL.
 * Os models importam esta instância para se registrarem (ver src/models/index.js).
 */
const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: 'mysql',
  logging: env.nodeEnv === 'development' ? console.log : false,
  define: {
    // padrão camelCase nos atributos, snake_case nas colunas do banco
    underscored: true,
    timestamps: true,
  },
});

module.exports = sequelize;
