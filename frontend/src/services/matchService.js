import api from './api.js';

/**
 * Serviço de Jogos. Centraliza as chamadas HTTP para /api/jogos.
 */
const matchService = {
  async list(params = {}) {
    const { data } = await api.get('/jogos', { params });
    return data.data; // { items, pagination }
  },

  async getById(id) {
    const { data } = await api.get(`/jogos/${id}`);
    return data.data.match;
  },

  async create(payload) {
    const { data } = await api.post('/jogos', payload);
    return data.data.match;
  },

  async update(id, payload) {
    const { data } = await api.put(`/jogos/${id}`, payload);
    return data.data.match;
  },

  async remove(id) {
    await api.delete(`/jogos/${id}`);
  },

  async generate(payload) {
    const { data } = await api.post('/jogos/gerar-confrontos', payload);
    return data.data; // { created, skipped, byeTeamId, totalGenerated }
  },

  async updateScore(id, payload) {
    const { data } = await api.patch(`/jogos/${id}/placar`, payload);
    return data.data; // { match, advancement }
  },
};

export default matchService;
