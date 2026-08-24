import api from './api.js';

/**
 * Busca global (Sprint 14) — cruza modalidades, equipes e locais do mapa
 * por nome. Ver backend/src/services/searchService.js para o escopo
 * completo da decisão (por que jogos ficaram de fora).
 */
const searchService = {
  async search(q) {
    const { data } = await api.get('/busca', { params: { q } });
    return data.data; // { modalidades, equipes, locais }
  },
};

export default searchService;
