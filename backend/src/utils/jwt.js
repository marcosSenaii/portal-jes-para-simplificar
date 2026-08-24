const jwt = require('jsonwebtoken');
const env = require('../config/env');

/**
 * Utilitário central de JWT. Usado pelo authController (Sprint 2) e
 * pelo authMiddleware para gerar e validar tokens de acesso.
 */

/**
 * Gera um token JWT assinado.
 * @param {Object} payload - dados a incluir no token (ex: { id, role }).
 * @returns {string} token assinado.
 */
function signToken(payload) {
  return jwt.sign(payload, env.jwt.secret, { expiresIn: env.jwt.expiresIn });
}

/**
 * Verifica e decodifica um token JWT.
 * @param {string} token
 * @returns {Object} payload decodificado.
 * @throws {jwt.JsonWebTokenError | jwt.TokenExpiredError}
 */
function verifyToken(token) {
  return jwt.verify(token, env.jwt.secret);
}

module.exports = { signToken, verifyToken };
