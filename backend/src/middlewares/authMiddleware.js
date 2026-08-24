const { verifyToken } = require('../utils/jwt');
const User = require('../models/User');

/**
 * Middleware de autenticação.
 * Espera o header: Authorization: Bearer <token>
 *
 * Valida a assinatura/expiração do token e busca o usuário correspondente
 * no banco (garantindo que ele ainda existe), populando `req.user` com o
 * usuário autenticado (sem o campo de senha).
 */
async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ success: false, message: 'Token não informado.' });
  }

  const [, token] = authHeader.split(' ');

  if (!token) {
    return res.status(401).json({ success: false, message: 'Token malformado.' });
  }

  try {
    const decoded = verifyToken(token);

    const user = await User.findByPk(decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Usuário não encontrado.' });
    }

    req.user = user.toSafeJSON();
    return next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Token inválido ou expirado.' });
  }
}

module.exports = authMiddleware;
