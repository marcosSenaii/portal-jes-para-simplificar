import api from './api.js';

/**
 * Serviço de Equipes. Centraliza as chamadas HTTP para /api/equipes.
 */
const teamService = {
  async list(params = {}) {
    const { data } = await api.get('/equipes', { params });
    return data.data; // { items, pagination }
  },

  async getById(id) {
    const { data } = await api.get(`/equipes/${id}`);
    return data.data.team;
  },

  async create(payload) {
    const { data } = await api.post('/equipes', payload);
    return data.data.team;
  },

  async update(id, payload) {
    const { data } = await api.put(`/equipes/${id}`, payload);
    return data.data.team;
  },

  async remove(id) {
    await api.delete(`/equipes/${id}`);
  },
};

export default teamService;
