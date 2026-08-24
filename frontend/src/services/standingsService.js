import api from './api.js';

/**
 * Serviço de Classificação. A tabela é sempre calculada pelo backend
 * a partir dos jogos finalizados — não há endpoints de escrita.
 */
const standingsService = {
  async get(modalityId) {
    const { data } = await api.get('/classificacao', { params: { modalityId } });
    return data.data; // { modality, standings }
  },
};

export default standingsService;
