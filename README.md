# Portal JES

Sistema web de gerenciamento dos **Jogos Estudantis SESI (JES)** — substitui o aplicativo Copa Fácil por uma plataforma moderna, completa e centralizada para organização de campeonatos escolares.

> 📄 Consulte [`PROJECT_RULES.md`](./PROJECT_RULES.md) para todas as regras de negócio, entidades e convenções do projeto.

## Status

✅ **Sprint 16 concluída — roadmap original (Sprints 0–16) finalizado.** Auditoria completa de ponta a ponta: migrations validadas em sequência real (`up`/`down`) num banco zerado, smoke test funcional cobrindo todos os domínios integrados (autenticação → modalidades → equipes → confrontos → placar → classificação → chaveamento → MVP → dashboard → busca → perfil), e correção de acessibilidade no `Modal.jsx` (fecha com Escape, gerencia foco, prende Tab dentro do modal) — válida para todo diálogo do sistema, já que `ConfirmDialog` é construído sobre `Modal`. Nenhum outro bug encontrado na auditoria (formulários, responsividade e `aria-label` já estavam consistentes desde as sprints anteriores).

📌 **Pós-roadmap:** três correções de bugs reportados em uso real (foco de formulário em modais, erro intermitente "Equipe não encontrada" no MySQL, responsividade quebrada por um `min-width` de flexbox no layout) e a **remoção completa da funcionalidade de Mapa da Escola** (Sprint 12), a pedido do usuário. Ver `HANDOFF.md` para o histórico detalhado de cada uma dessas mudanças.

## Stack

**Frontend:** React (Vite) · React Router DOM · Axios · Context API · React Icons · Framer Motion · Tailwind CSS · Recharts (gráficos do Dashboard)
**Backend:** Node.js · Express · Sequelize · MySQL · JWT · bcrypt

## Estrutura do repositório

```
portal-jes/
├── frontend/          # Aplicação React (Vite)
│   └── src/
│       ├── components/layout/   # Navbar, Sidebar, Footer, MainLayout
│       ├── context/              # AuthContext, ThemeContext
│       ├── hooks/
│       ├── pages/
│       ├── routes/               # AppRoutes.jsx
│       ├── services/             # api.js (Axios)
│       ├── styles/
│       └── utils/
├── backend/            # API REST (Node/Express)
│   └── src/
│       ├── config/                # env.js, database.js, config.js (CLI)
│       ├── controllers/
│       ├── database/              # migrations/, seeders/
│       ├── middlewares/           # auth, role, errorHandler
│       ├── models/
│       ├── routes/
│       ├── services/
│       └── utils/                 # jwt.js
├── PROJECT_RULES.md
└── README.md
```

## Como rodar o projeto

### Pré-requisitos
- Node.js 18+
- MySQL 8+

### Backend

```bash
cd backend
cp .env.example .env      # preencha as credenciais do MySQL e o JWT_SECRET
npm install
npm run db:migrate         # cria as tabelas (users, por enquanto)
npm run db:seed            # cria o administrador padrão para o primeiro acesso
npm run dev                # inicia em http://localhost:3333
```

**Login padrão (ambiente de desenvolvimento):** `admin@jes.sesi.br` / `admin123` — troque a senha em produção.

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev                # inicia em http://localhost:5173
```

## Roadmap de Sprints

Veja a tabela completa em [`PROJECT_RULES.md`](./PROJECT_RULES.md#7-roadmap-de-sprints-referência).

| Sprint | Entrega |
|---|---|
| ✅ 0 | Planejamento e arquitetura |
| ✅ 1 | Interface e identidade visual |
| ✅ 2 | Autenticação |
| ✅ 3 | Modalidades |
| ✅ 4 | Equipes |
| ✅ 5 | Jogos |
| ✅ 6 | Organização dos campeonatos |
| ✅ 7 | Placar em tempo real |
| ✅ 8 | Classificação |
| ✅ 9 | Chaveamento |
| ✅ 10 | Dashboard administrativo |
| ✅ 11 | MVP / Hall da Fama |
| ✅ 12 | ~~Mapa da escola~~ (removida posteriormente a pedido do usuário) |
| ✅ 13 | Perfil e configurações |
| ✅ 14 | Melhorias gerais |
| ✅ 15 | Refatoração e otimização |
| ✅ 16 | Polimento final |

**Roadmap original 100% concluído.** O sistema está funcionalmente completo, testado (backend via SQLite em memória a cada sprint, mais um smoke test end-to-end na Sprint 16) e documentado. Próximos passos ficam a critério de quem for evoluir o projeto — não há mais nenhuma sprint pendente no plano original.
