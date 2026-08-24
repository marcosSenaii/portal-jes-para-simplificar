const env = require('../config/env');

/**
 * Middleware global de tratamento de erros. Deve ser o último middleware
 * registrado em server.js (depois de todas as rotas).
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error(err);

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Erro interno do servidor.';

  return res.status(statusCode).json({
    success: false,
    message,
    ...(env.nodeEnv === 'development' ? { stack: err.stack } : {}),
  });
}

module.exports = errorHandler;
