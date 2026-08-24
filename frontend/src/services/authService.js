import api from './api.js';

/**
 * Serviço de autenticação. Centraliza todas as chamadas HTTP relacionadas
 * a login/cadastro/perfil — os componentes nunca chamam `api` diretamente
 * para essas rotas.
 */
const authService = {
  async login({ email, password }) {
    const { data } = await api.post('/auth/login', { email, password });
    return data.data; // { user, token }
  },

  async register({ name, email, password }) {
    const { data } = await api.post('/auth/register', { name, email, password });
    return data.data; // { user, token }
  },

  async me() {
    const { data } = await api.get('/auth/me');
    return data.data.user;
  },

  async updateProfile(payload) {
    const { data } = await api.put('/auth/me', payload);
    return data.data.user;
  },
};

export default authService;
