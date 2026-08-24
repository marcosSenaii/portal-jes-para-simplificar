import api from './api.js';

/**
 * Serviço de Modalidades. Centraliza as chamadas HTTP para /api/modalidades.
 */
const modalityService = {
  async list(params = {}) {
    const { data } = await api.get('/modalidades', { params });
    return data.data; // { items, pagination }
  },

  async getById(id) {
    const { data } = await api.get(`/modalidades/${id}`);
    return data.data.modality;
  },

  async create(payload) {
    const { data } = await api.post('/modalidades', payload);
    return data.data.modality;
  },

  async update(id, payload) {
    const { data } = await api.put(`/modalidades/${id}`, payload);
    return data.data.modality;
  },

  async remove(id) {
    await api.delete(`/modalidades/${id}`);
  },
};

export default modalityService;
