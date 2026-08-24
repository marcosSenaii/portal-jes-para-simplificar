/**
 * Configuração exigida pelo sequelize-cli (formato CommonJS simples,
 * sem depender de ../config/env.js para não quebrar o CLI fora do runtime da app).
 */
require('dotenv').config();

const base = {
  username: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || null,
  database: process.env.DB_NAME || 'portal_jes',
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  dialect: 'mysql',
};

module.exports = {
  development: base,
  test: { ...base, database: `${base.database}_test` },
  production: base,
};
