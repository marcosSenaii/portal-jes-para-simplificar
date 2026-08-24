import { lazy, Suspense } from 'react';
import { Routes, Route, Outlet } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import Home from '../pages/Home.jsx';
import Login from '../pages/Login.jsx';
import NotFound from '../pages/NotFound.jsx';
import Modalidades from '../pages/Modalidades.jsx';
import Equipes from '../pages/Equipes.jsx';
import Jogos from '../pages/Jogos.jsx';
import Classificacao from '../pages/Classificacao.jsx';
import Chaveamento from '../pages/Chaveamento.jsx';
import HallDaFama from '../pages/HallDaFama.jsx';
import Spinner from '../components/ui/Spinner.jsx';

/**
 * Páginas exclusivamente administrativas carregadas sob demanda
 * (`React.lazy`, Sprint 15).
 *
 * Decisão: só as páginas que **só existem** dentro de `/admin/*` entram
 * aqui — `Classificacao`/`Chaveamento` continuam com import estático
 * porque o mesmo componente também é usado nas rotas públicas
 * (`/classificacao`, `/chaveamento`), então já fariam parte do bundle
 * inicial de qualquer forma; duplicar o import como lazy não economizaria
 * nada. O ganho real aqui é para quem visita só as páginas públicas do
 * campeonato (o público-alvo majoritário) — o painel do administrador
 * (CRUDs, Dashboard com `recharts`, etc.) nunca é baixado por essas
 * pessoas.
 */
const Dashboard = lazy(() => import('../pages/admin/Dashboard.jsx'));
const AdminModalidades = lazy(() => import('../pages/admin/Modalidades.jsx'));
const AdminEquipes = lazy(() => import('../pages/admin/Equipes.jsx'));
const AdminJogos = lazy(() => import('../pages/admin/Jogos.jsx'));
const OrganizarCampeonato = lazy(() => import('../pages/admin/OrganizarCampeonato.jsx'));
const AdminMvps = lazy(() => import('../pages/admin/Mvps.jsx'));
const Perfil = lazy(() => import('../pages/admin/Perfil.jsx'));
const Configuracoes = lazy(() => import('../pages/admin/Configuracoes.jsx'));

/**
 * Definição central de rotas do Portal JES.
 *
 * As rotas administrativas (`/admin/*`) exigem autenticação + perfil "admin"
 * (ver ProtectedRoute). Todas compartilham um único `<Suspense>` (em vez de
 * um por rota) — como estão todas atrás do mesmo `ProtectedRoute`, o
 * fallback só aparece uma vez, na primeira navegação para dentro do painel.
 */
export default function AppRoutes() {
  return (
    <Routes>
      {/* Layout público (sem sidebar) */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/modalidades" element={<Modalidades />} />
        <Route path="/equipes" element={<Equipes />} />
        <Route path="/jogos" element={<Jogos />} />
        <Route path="/classificacao" element={<Classificacao />} />
        <Route path="/chaveamento" element={<Chaveamento />} />
        <Route path="/mvps" element={<HallDaFama />} />
      </Route>

      {/* Layout administrativo (com sidebar) — protegido por autenticação + perfil admin */}
      <Route element={<ProtectedRoute requiredRole="admin" />}>
        <Route element={<MainLayout withSidebar />}>
          <Route
            element={
              <Suspense fallback={<Spinner fullScreen label="Carregando painel..." />}>
                <Outlet />
              </Suspense>
            }
          >
            <Route path="/admin" element={<Dashboard />} />
            <Route path="/admin/modalidades" element={<AdminModalidades />} />
            <Route path="/admin/equipes" element={<AdminEquipes />} />
            <Route path="/admin/jogos" element={<AdminJogos />} />
            <Route path="/admin/organizar" element={<OrganizarCampeonato />} />
            <Route path="/admin/classificacao" element={<Classificacao />} />
            <Route path="/admin/chaveamento" element={<Chaveamento />} />
            <Route path="/admin/mvps" element={<AdminMvps />} />
            <Route path="/admin/perfil" element={<Perfil />} />
            <Route path="/admin/configuracoes" element={<Configuracoes />} />
          </Route>
        </Route>
      </Route>

      {/* 404 */}
      <Route element={<MainLayout />}>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
