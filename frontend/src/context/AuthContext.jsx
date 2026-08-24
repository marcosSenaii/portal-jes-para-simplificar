import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api.js';
import authService from '../services/authService.js';

const STORAGE_KEY = 'jes:token';

const AuthContext = createContext(null);

/**
 * Provedor de autenticação do Portal JES.
 * Mantém o token JWT persistido em localStorage, injeta o header
 * Authorization no Axios e valida a sessão contra a API ao carregar a app.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEY));
  const [loading, setLoading] = useState(true);

  // Mantém o header Authorization do Axios sempre sincronizado com o token atual.
  useEffect(() => {
    if (token) {
      api.defaults.headers.common.Authorization = `Bearer ${token}`;
      localStorage.setItem(STORAGE_KEY, token);
    } else {
      delete api.defaults.headers.common.Authorization;
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [token]);

  // Ao montar (ou quando o token mudar), valida a sessão buscando o usuário atual.
  useEffect(() => {
    let cancelled = false;

    async function validateSession() {
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const currentUser = await authService.me();
        if (!cancelled) setUser(currentUser);
      } catch {
        // Token inválido/expirado: encerra a sessão silenciosamente.
        if (!cancelled) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    setLoading(true);
    validateSession();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const login = useCallback(async (email, password) => {
    const { user: loggedUser, token: newToken } = await authService.login({ email, password });
    setToken(newToken);
    setUser(loggedUser);
    return loggedUser;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const { user: newUser, token: newToken } = await authService.register({ name, email, password });
    setToken(newToken);
    setUser(newUser);
    return newUser;
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
  }, []);

  // Atualiza o perfil do usuário autenticado e já sincroniza o estado local
  // (nome/avatar exibidos na Navbar, por exemplo, refletem na hora).
  const updateProfile = useCallback(async (payload) => {
    const updatedUser = await authService.updateProfile(payload);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const isAuthenticated = Boolean(token && user);
  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{ user, token, login, register, logout, updateProfile, isAuthenticated, isAdmin, loading }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de um AuthProvider.');
  return context;
}
