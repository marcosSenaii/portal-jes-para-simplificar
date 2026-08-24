import api from './api.js';

/**
 * Serviço de MVPs. Centraliza as chamadas HTTP para /api/mvps.
 */
const mvpService = {
  async list(params = {}) {
    const { data } = await api.get('/mvps', { params });
    return data.data; // { items, pagination }
  },

  async getById(id) {
    const { data } = await api.get(`/mvps/${id}`);
    return data.data.mvp;
  },

  async create(payload) {
    const { data } = await api.post('/mvps', payload);
    return data.data.mvp;
  },

  async update(id, payload) {
    const { data } = await api.put(`/mvps/${id}`, payload);
    return data.data.mvp;
  },

  async remove(id) {
    await api.delete(`/mvps/${id}`);
  },
};

export default mvpService;
