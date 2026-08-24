const User = require('../models/User');
const { signToken } = require('../utils/jwt');
const HttpError = require('../utils/HttpError');
/**
 * Registra um novo usuário.
 * Por padrão, todo cadastro público recebe o perfil "user" (somente visualização).
 * A promoção para "admin" é feita manualmente (seeder ou diretamente no banco),
 * garantindo que apenas pessoas de confiança tenham acesso ao painel administrativo.
 */
async function register({ name, email, password }) {
  if (!name || !email || !password) {
    throw new HttpError(400, 'Nome, e-mail e senha são obrigatórios.');
  }

  if (password.length < 6) {
    throw new HttpError(400, 'A senha deve ter ao menos 6 caracteres.');
  }

  const existing = await User.findOne({ where: { email } });
  if (existing) {
    throw new HttpError(409, 'Já existe um usuário cadastrado com este e-mail.');
  }

  const user = await User.create({ name, email, password, role: 'user' });
  const token = signToken({ id: user.id, role: user.role });

  return { user: user.toSafeJSON(), token };
}

/**
 * Autentica um usuário existente e retorna um token JWT.
 */
async function login({ email, password }) {
  if (!email || !password) {
    throw new HttpError(400, 'E-mail e senha são obrigatórios.');
  }

  const user = await User.findOne({ where: { email } });
  if (!user) {
    throw new HttpError(401, 'E-mail ou senha inválidos.');
  }

  const passwordMatches = await user.comparePassword(password);
  if (!passwordMatches) {
    throw new HttpError(401, 'E-mail ou senha inválidos.');
  }

  const token = signToken({ id: user.id, role: user.role });

  return { user: user.toSafeJSON(), token };
}

/**
 * Atualiza os dados do perfil do usuário autenticado (nome, e-mail, avatar
 * e, opcionalmente, senha).
 *
 * Regras (Sprint 13):
 * - `name`/`email`/`avatar` são opcionais — só o que for enviado é alterado.
 * - `email` deve permanecer único (validado excluindo o próprio usuário).
 * - Trocar a senha exige `currentPassword` correta e uma `newPassword` com
 *   ao menos 6 caracteres — evita que alguém com uma sessão "esquecida
 *   aberta" troque a senha sem confirmar a atual.
 */
async function updateProfile(userId, payload) {
  const { name, email, avatar, currentPassword, newPassword } = payload;

  const user = await User.findByPk(userId);
  if (!user) throw new HttpError(404, 'Usuário não encontrado.');

  if (name !== undefined) {
    if (!name.trim()) throw new HttpError(400, 'O nome não pode ficar vazio.');
    user.name = name.trim();
  }

  if (email !== undefined) {
    if (!email.trim()) throw new HttpError(400, 'O e-mail não pode ficar vazio.');
    const existing = await User.findOne({ where: { email } });
    if (existing && existing.id !== user.id) {
      throw new HttpError(409, 'Já existe um usuário cadastrado com este e-mail.');
    }
    user.email = email.trim();
  }

  if (avatar !== undefined) {
    user.avatar = avatar || null;
  }

  if (newPassword !== undefined) {
    if (!currentPassword) {
      throw new HttpError(400, 'Informe a senha atual para definir uma nova senha.');
    }
    const passwordMatches = await user.comparePassword(currentPassword);
    if (!passwordMatches) {
      throw new HttpError(401, 'Senha atual incorreta.');
    }
    if (newPassword.length < 6) {
      throw new HttpError(400, 'A nova senha deve ter ao menos 6 caracteres.');
    }
    user.password = newPassword; // hash aplicado pelo hook beforeUpdate do model
  }

  await user.save();
  return user.toSafeJSON();
}

module.exports = { register, login, updateProfile, HttpError };
