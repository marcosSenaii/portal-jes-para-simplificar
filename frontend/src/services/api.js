import axios from 'axios';

/**
 * Client Axios central do Portal JES.
 * Toda chamada HTTP do frontend deve passar por esta instância,
 * nunca importar axios diretamente em componentes/páginas.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3333/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Em caso de 401 (token ausente/expirado/inválido), limpa a sessão local.
 * A UI reage a isso porque o AuthContext observa o token no localStorage
 * através do próprio fluxo de login/logout; aqui garantimos que uma resposta
 * 401 vinda de qualquer chamada não deixe um token inválido "pendurado".
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('jes:token');
      delete api.defaults.headers.common.Authorization;
    }
    return Promise.reject(error);
  }
);

export default api;
