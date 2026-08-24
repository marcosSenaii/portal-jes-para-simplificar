/**
 * Centraliza a leitura das variáveis de ambiente.
 * Nenhum outro arquivo deve chamar `process.env` diretamente — sempre importar daqui.
 */
require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3333,
  nodeEnv: process.env.NODE_ENV || 'development',

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    name: process.env.DB_NAME || 'portal_jes',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'change_me',
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },

  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  },
};
