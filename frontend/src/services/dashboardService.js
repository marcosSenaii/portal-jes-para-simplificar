import api from './api.js';

/**
 * Serviço do Dashboard administrativo. Endpoint único que já retorna
 * todos os contadores, gráficos e atividades recentes agregados.
 */
const dashboardService = {
  async get() {
    const { data } = await api.get('/dashboard');
    return data.data; // { counters, countsByModality, matchesByDay, recentActivity }
  },
};

export default dashboardService;
