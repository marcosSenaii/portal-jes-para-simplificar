import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Sidebar from './Sidebar.jsx';
import Footer from './Footer.jsx';

/**
 * Layout principal do Portal JES.
 * `withSidebar` controla a exibição do menu administrativo lateral —
 * as páginas públicas (usuário comum) não devem exibi-lo.
 *
 * `min-w-0` no container flex e no `<main>` é necessário porque o padrão
 * CSS de um item flex é `min-width: auto` (não `0`) — sem isso, qualquer
 * página filha com conteúdo intrinsecamente largo (uma tabela com
 * `min-w-[...]`, o chaveamento com cards de `w-56` lado a lado) impede o
 * `<main>` de encolher, e o navegador expande o layout inteiro em vez de
 * conter a rolagem horizontal dentro do `overflow-x-auto` de cada página —
 * quebrando a responsividade mesmo quando a página já usa os padrões
 * corretos (correção pós-Sprint 16, reportada pelo usuário).
 */
export default function MainLayout({ withSidebar = false }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-surface-light text-slate-800 dark:bg-surface-dark dark:text-slate-100">
      <Navbar
        showMenuButton={withSidebar}
        onMenuClick={() => setMobileMenuOpen((v) => !v)}
      />

      <div className="flex min-w-0 flex-1">
        {withSidebar && (
          <Sidebar open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
        )}
        <main className="min-w-0 flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>

      <Footer />
    </div>
  );
}
