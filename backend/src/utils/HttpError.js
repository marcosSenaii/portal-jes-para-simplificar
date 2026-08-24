/**
 * Erro HTTP genérico, usado pelos services para sinalizar falhas de negócio
 * (validação, não encontrado, conflito, etc.) com o status code correto.
 * O errorHandler global (middlewares/errorHandler.js) sabe interpretá-lo.
 */
class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = HttpError;
