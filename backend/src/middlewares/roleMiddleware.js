/**
 * Middleware de autorização por perfil.
 * Deve ser usado sempre APÓS o authMiddleware, pois depende de `req.user`.
 *
 * Uso: router.post('/modalidades', authMiddleware, roleMiddleware('admin'), controller.create)
 *
 * @param {...string} allowedRoles - perfis permitidos para a rota (ex: 'admin').
 */
function roleMiddleware(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Não autenticado.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Acesso não autorizado para este perfil.' });
    }

    return next();
  };
}

module.exports = roleMiddleware;
