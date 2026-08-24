const authService = require('../services/authService');

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const result = await authService.register({ name, email, password });
    return res.status(201).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const result = await authService.login({ email, password });
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

/**
 * Retorna os dados do usuário autenticado.
 * `req.user` já é populado pelo authMiddleware.
 */
async function me(req, res) {
  return res.status(200).json({ success: true, data: { user: req.user } });
}

/**
 * Atualiza o perfil do usuário autenticado.
 */
async function updateMe(req, res, next) {
  try {
    const user = await authService.updateProfile(req.user.id, req.body);
    return res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login, me, updateMe };
