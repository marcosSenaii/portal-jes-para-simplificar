import api from './api.js';

/**
 * Serviço de Chaveamento. Sempre derivado dos jogos — não há endpoints de escrita
 * (o avanço de vencedores é automático, feito pelo backend ao finalizar um jogo).
 */
const bracketService = {
  async get(modalityId) {
    const { data } = await api.get('/chaveamento', { params: { modalityId } });
    return data.data; // { modality, phases, champion }
  },
};

export default bracketService;
