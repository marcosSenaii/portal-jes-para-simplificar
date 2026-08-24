# HANDOFF — Portal JES

> Documento de transferência de contexto do **Portal JES**. Leia isto antes de tocar em qualquer código — ele resume tudo que foi decidido e construído ao longo das 17 sprints, para que qualquer evolução futura continue sem retrabalho ou inconsistência com o que já existe.

---

## 1. O que é o projeto

**Portal JES** é um sistema web de gerenciamento dos Jogos Estudantis SESI (JES), substituindo o app "Copa Fácil". Foi construído em **17 sprints (0 a 16)**, uma de cada vez, sob demanda do usuário ("Sprint N"). As regras de negócio completas e o roadmap oficial das 17 sprints estão em **`PROJECT_RULES.md`** (raiz do repo) — esse arquivo é a fonte da verdade e deve continuar sendo consultado e atualizado caso o projeto evolua além do roadmap original.

**Estado atual: Sprints 0 a 16 concluídas e testadas — roadmap original 100% finalizado.** Não há mais sprints pendentes no plano original; ver seção 9 para sugestões de próximos passos caso o projeto continue evoluindo.

---

## 2. Stack e arquitetura

**Frontend:** React 18 (Vite) · React Router DOM v6 · Axios · Context API · React Icons · Framer Motion · Tailwind CSS · Recharts (só no Dashboard, lazy-loaded)
**Backend:** Node.js · Express · Sequelize (dialect `mysql`, driver `mysql2`) · JWT (`jsonwebtoken`) · `bcryptjs`
**Padrão:** REST API (`/api/*`), arquitetura MVC em camadas no backend (`routes → controllers → services → models`), componentização no frontend.

### Decisões arquiteturais importantes (não reverter sem motivo forte)

1. **Sem WebSocket.** A stack obrigatória não incluía WebSocket, então toda a "atualização em tempo real" (placar, classificação, chaveamento, dashboard) foi resolvida com **polling** via um hook único e reutilizável: `frontend/src/hooks/usePolling.js`. Páginas públicas de Jogos/Classificação/Chaveamento fazem polling silencioso (sem piscar loading) a cada 8–30s (mais rápido quando há jogo "em andamento"); o Dashboard admin faz a cada 20s.
2. **Classificação e Chaveamento nunca são persistidos** — são sempre **calculados on-the-fly** a partir da tabela `matches` no momento da consulta (`standingsService.js`, `bracketService.js`). Isso evita qualquer necessidade de sincronização manual: atualizar um placar automaticamente "atualiza" a classificação/chaveamento, porque eles são recalculados a cada request.
3. **`bracketPosition` no model `Match`** é o mecanismo que permite o avanço automático de vencedores entre fases eliminatórias (Sprint 9). Cada jogo de fase eliminatória recebe uma posição sequencial (0, 1, 2...) dentro da sua fase, atribuída automaticamente ao criar o jogo. Jogos são pareados por posição (0↔1, 2↔3...) e, quando ambos os jogos de um par são finalizados com vencedor definido, o backend cria (ou realinha) automaticamente o jogo da fase seguinte. Lógica isolada em `backend/src/services/bracketAdvancement.js` (módulo standalone, sem depender de `matchService`, para evitar dependência circular — `matchService.updateScore()` importa e chama `tryAdvanceWinner()`).
4. **Endpoint de placar dedicado**: `PATCH /api/jogos/:id/placar` (separado do `PUT /api/jogos/:id` genérico) para uma UX rápida durante a partida, sem reenviar equipes/local/data. Retorna `{ match, advancement }`.
5. **Todas as leituras são públicas** (modalidades, equipes, jogos, classificação, chaveamento, MVPs/Hall da Fama) — só escrita (`POST`/`PUT`/`PATCH`/`DELETE`) exige `authMiddleware` + `roleMiddleware('admin')`. **Única exceção:** `GET /api/dashboard` é admin-only (é uma tela exclusivamente administrativa).
6. **Integridade referencial protetiva:** FKs usam `RESTRICT` onde a perda de histórico seria grave (ex: não dá pra excluir uma modalidade com equipes/jogos vinculados, nem uma equipe com aluno que já foi MVP) e `CASCADE` onde faz sentido (excluir uma equipe cascateia a exclusão dos seus alunos). Erros de `SequelizeForeignKeyConstraintError` são capturados nos services e convertidos em mensagens amigáveis (ver `teamService.remove()` como referência do padrão).
7. **Sem upload de arquivos.** Fotos (aluno, MVP) são campos de texto (`STRING`) com URL — não há endpoint de upload nem storage de arquivos configurado. Isso é intencional (fora do escopo definido) e deve continuar assim a menos que o usuário peça explicitamente.
8. **`HttpError`** (`backend/src/utils/HttpError.js`) é a classe de erro compartilhada por todos os services — sempre `throw new HttpError(statusCode, message)`, nunca `throw new Error(...)` cru em lógica de negócio. O `errorHandler` global (`middlewares/errorHandler.js`) sabe interpretá-la.
9. **Padrão de resposta da API:** sucesso `{ success: true, data: ... }`; erro `{ success: false, message: ... }`.
10. **Bundle splitting no frontend:** o Dashboard é a única página que usa `recharts` (biblioteca pesada), então é carregado via `React.lazy` + `Suspense` em `AppRoutes.jsx`, evitando inflar o bundle inicial de todo mundo.
11. **Toda query dentro de um `sequelize.transaction()` PRECISA passar `{ transaction }`, sem exceção — inclusive leituras.** Ver bug real corrigido pós-Sprint 16 no item abaixo: esquecer isso em uma única query causa erros intermitentes só em produção (MySQL com pool de conexões), nunca nos testes com SQLite em memória usados durante o desenvolvimento (que efetivamente usam uma única conexão, mascarando o problema). `teamService.js` é o único arquivo com transações no projeto — qualquer novo `sequelize.transaction()` adicionado no futuro deve seguir essa regra à risca.

---

## 3. Estrutura de pastas (estado atual)

```
portal-jes/
├── PROJECT_RULES.md          # Fonte da verdade: regras de negócio + roadmap das 17 sprints
├── README.md                 # Instruções de setup + status/checklist do roadmap
├── HANDOFF.md                # Este arquivo
├── .gitignore
│
├── backend/
│   ├── package.json
│   ├── server.js             # Entry point: conecta no DB e sobe o Express
│   ├── .env.example
│   ├── .sequelizerc          # Aponta paths de migrations/seeders para src/database/
│   └── src/
│       ├── app.js            # Configura Express, CORS, JSON, monta rotas, errorHandler.
│       │                       Requer `./models` no topo (side-effect: registra associações)
│       ├── config/
│       │   ├── env.js        # Única fonte de `process.env` no runtime da app
│       │   ├── database.js   # Instância única do Sequelize (MySQL)
│       │   └── config.js     # Config no formato exigido pelo sequelize-cli
│       ├── models/
│       │   ├── index.js      # Loader: lê todos os models da pasta, chama .associate(models)
│       │   ├── User.js
│       │   ├── Modality.js
│       │   ├── Team.js
│       │   ├── Student.js
│       │   ├── Match.js
│       │   └── Mvp.js
│       ├── database/
│       │   ├── migrations/   # 10 migrations, numeradas 20260101000001 a 000010 (ver seção 5)
│       │   └── seeders/      # 1 seeder: admin padrão
│       ├── controllers/      # authController, modalityController, teamController,
│       │                       matchController, standingsController, bracketController,
│       │                       dashboardController, mvpController
│       ├── services/         # A CAMADA COM A LÓGICA DE NEGÓCIO — ver seção 6
│       ├── routes/           # Um arquivo por domínio + index.js central
│       ├── middlewares/      # authMiddleware, roleMiddleware, errorHandler
│       └── utils/            # jwt.js, HttpError.js
│
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js    # Design tokens: cores primary/accent/gold/surface/ink
    ├── postcss.config.js
    ├── index.html            # Fontes Poppins (display) + Inter (body) via Google Fonts
    ├── .env.example
    └── src/
        ├── main.jsx           # Providers: ThemeProvider > ToastProvider > AuthProvider
        ├── App.jsx
        ├── routes/
        │   ├── AppRoutes.jsx  # Definição central de todas as rotas
        │   └── ProtectedRoute.jsx
        ├── context/           # AuthContext, ThemeContext, ToastContext
        ├── hooks/              # useDebounce, usePolling
        ├── services/           # 1 arquivo por domínio, todos usam api.js (Axios)
        ├── components/
        │   ├── layout/         # Navbar, Sidebar, Footer, MainLayout
        │   ├── ui/              # Biblioteca de componentes reutilizáveis — ver seção 7
        │   └── domain/          # ScoreUpdateModal (componentes acoplados a um domínio específico)
        ├── pages/                # Páginas públicas
        │   └── admin/            # Páginas administrativas (dentro de /admin/*, protegidas)
        ├── utils/                # constants.js, formatters.js
        └── styles/index.css      # Diretivas Tailwind + utilitários customizados (.scoreboard-clip etc.)
```

---

## 4. Como rodar (para quem for testar)

```bash
# Backend
cd backend
cp .env.example .env      # preencher credenciais do MySQL e JWT_SECRET
npm install
npm run db:migrate
npm run db:seed           # cria o admin padrão
npm run dev                # http://localhost:3333

# Frontend
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

**Login padrão (dev):** `admin@jes.sesi.br` / `admin123` (criado pelo seeder `20260101000002-demo-admin.js`).

**Importante para testes locais:** não há MySQL disponível no ambiente de execução do Claude. Durante o desenvolvimento, cada sprint foi validada trocando temporariamente `backend/src/config/database.js` para usar SQLite em memória (via variável de ambiente `TEST_SQLITE=1`) e rodando scripts de teste ad-hoc (`test_*.js` na raiz do backend, sempre **apagados** ao final, junto com a reversão do `database.js` para o MySQL original). Se for continuar essa prática, siga o mesmo padrão: nunca deixe esses arquivos de teste nem a versão SQLite do `database.js` no commit final.

---

## 5. Banco de dados — schema atual

Todas as tabelas usam `underscored: true` (colunas em `snake_case`, atributos em `camelCase` no JS) e timestamps automáticos (`created_at`/`updated_at`).

| Tabela | Colunas principais | FKs | Observações |
|---|---|---|---|
| `users` | name, email (unique), password (hash bcrypt), role (`user`\|`admin`), avatar | — | Hash automático via hooks `beforeCreate`/`beforeUpdate` |
| `modalities` | name, category, gender (`masculino`\|`feminino`\|`misto`), description | — | |
| `teams` | name, modality_id, coach_name | `modality_id` → modalities (RESTRICT) | |
| `students` | name, number, classroom, photo, team_id | `team_id` → teams (**CASCADE**) | Sincronizado via diffing no `teamService.update()` |
| `matches` | modality_id, team_a_id, team_b_id, location, date, time, phase (`grupos`\|`oitavas`\|`quartas`\|`semifinal`\|`final`), status (`agendado`\|`em_andamento`\|`finalizado`), score_a, score_b, **bracket_position** | modality_id, team_a_id, team_b_id → RESTRICT | `bracket_position` adicionado em migration separada (Sprint 9) |
| `mvps` | student_id, modality_id, year, edition, justification | student_id, modality_id → **RESTRICT** | `UNIQUE(modality_id, edition)` |

**Migrations (em ordem):**
```
20260101000001-create-users.js
20260101000003-create-modalities.js
20260101000004-create-teams.js
20260101000005-create-students.js
20260101000006-create-matches.js
20260101000007-add-bracket-position-to-matches.js
20260101000008-create-mvps.js
20260101000009-create-locations.js   ← criava a tabela do Mapa da Escola
20260101000010-drop-locations.js     ← desfaz a anterior (Mapa removido pós-Sprint 16) — última
```
(Não existe `...000002...`; foi pulado intencionalmente — não é um bug. A tabela `locations` existiu entre as migrations 000009 e 000010 — ver "Remoção do Mapa da Escola", mais abaixo.)

---

## 6. API — referência completa

Prefixo: `/api`. Todas as rotas de escrita exigem header `Authorization: Bearer <token>` de um usuário `role: admin` — **exceção:** `PUT /auth/me` exige apenas autenticação (qualquer usuário logado edita o próprio perfil, sem checagem de role).

| Domínio | Rotas |
|---|---|
| **Auth** | `POST /auth/register` (público, sempre cria `role:user`) · `POST /auth/login` · `GET /auth/me` (autenticado) · `PUT /auth/me` (autenticado — atualiza `name`/`email`/`avatar`; troca de senha via `currentPassword`+`newPassword`) |
| **Modalidades** | `GET /modalidades` (search, gender, category, sortBy, order, page, limit) · `GET /modalidades/:id` · `POST` · `PUT /:id` · `DELETE /:id` (admin) |
| **Equipes** | `GET /equipes` (search, modalityId, sortBy, order, page, limit; inclui `modality` + `students`) · `GET /:id` · `POST` (aceita `students: []` aninhado) · `PUT /:id` (sincroniza `students: []` por diff de `id`) · `DELETE /:id` (admin) |
| **Jogos** | `GET /jogos` (modalityId, teamId, status, phase, date, sortBy, order, page, limit) · `GET /:id` · `POST` (valida equipe≠equipe, conflito local/hora, duplicidade) · `PUT /:id` · `PATCH /:id/placar` (`{status?, scoreA?, scoreB?}`, retorna `{match, advancement}`) · `DELETE /:id` (admin) · **`POST /jogos/gerar-confrontos`** (admin — geração automática round-robin ou sorteio eliminatório) |
| **Classificação** | `GET /classificacao?modalityId=` (público, sempre calculado, nunca persistido) |
| **Chaveamento** | `GET /chaveamento?modalityId=` (público, retorna `{modality, phases: {oitavas,quartas,semifinal,final}, champion}`) |
| **Dashboard** | `GET /dashboard` (**admin only** — retorna `{counters, countsByModality, matchesByDay, recentActivity}`) |
| **MVPs** | `GET /mvps` (modalityId, year, edition, sortBy, order, page, limit — Hall da Fama) · `GET /:id` · `POST` (admin, valida elegibilidade do aluno) · `PUT /:id` · `DELETE /:id` |
| **Busca** | `GET /busca?q=` (público — cruza modalidades/equipes por nome, 5 resultados cada, `q` com 2+ caracteres) |

---

## 7. Frontend — convenções e biblioteca de componentes

### Design tokens (`tailwind.config.js`)
- Cores: `primary` (azul, `#1355d8` no 500), `accent` (verde-ciano, `#17d9bb` no 400), `gold` (dourado, usado em destaques de MVP/campeão), `surface.light`/`surface.dark`/`surface.dark-elevated`, `ink.950` (navy quase preto do hero).
- Tipografia: `font-display` = Poppins (títulos/números), `font-sans` = Inter (corpo).
- Classe utilitária de assinatura visual: `.scoreboard-clip` (recorte diagonal do hero da Home) e `.eyebrow` (rótulo pequeno em caixa alta).
- Tema claro/escuro via classe `.dark` no `<html>`, persistido em `localStorage` (`ThemeContext`).

### Componentes reutilizáveis (`components/ui/`)
`Button` (variants: primary/accent/secondary/ghost/danger), `Card` (`interactive` prop para hover), `Badge` (variants: live/scheduled/finished/success/warning/neutral, `pulse` prop), `Input`, `Select` (⚠️ **controlado** — sempre passar `value`+`onChange`, não usa `defaultValue`), `Table`, `Modal`, `ConfirmDialog`, `Pagination`, `Skeleton`/`SkeletonCard`/`SkeletonRow`, `Spinner`, `Logo`.

### Padrão de página com listagem administrativa (CRUD)
Toda página `pages/admin/X.jsx` segue o mesmo esqueleto: `useDebounce` na busca → `useEffect` refaz fetch quando filtros/página mudam → tabela com `SkeletonRow` durante loading → `Modal` de criar/editar com validação client-side + erro do backend via `toast` → `ConfirmDialog` antes de excluir → `Pagination` no fim. Use esse padrão ao construir novas telas admin.

### Serviços (`services/*.js`)
Um arquivo por domínio, sempre usando o client central `services/api.js` (nunca importar `axios` direto em componentes). `api.js` já tem interceptor de resposta que limpa a sessão em `401`.

### Rotas (`routes/AppRoutes.jsx`)
Páginas públicas ficam dentro de `<Route element={<MainLayout />}>`; páginas admin ficam dentro de `<Route element={<ProtectedRoute requiredRole="admin" />}><Route element={<MainLayout withSidebar />}>`. Ao adicionar uma nova página pública que também faz sentido para o admin ver dentro do painel (como Classificação/Chaveamento), registre **o mesmo componente** nas duas rotas em vez de duplicar código.

### Menu (Sidebar)
`components/layout/Sidebar.jsx` tem duas listas: `NAV_ITEMS` (gestão do campeonato) e `ACCOUNT_ITEMS` (conta: "Meu Perfil" → `/admin/perfil`, "Configurações" → `/admin/configuracoes`), renderizadas em blocos separados (a segunda fixada no rodapé via `mt-auto`).

### Perfil e Preferências (Sprint 13)
- `context/AuthContext.jsx` ganhou `updateProfile(payload)` — chama `PUT /auth/me` e já sincroniza o `user` local (a Navbar reflete nome/avatar novos na hora, sem precisar de reload).
- `context/PreferencesContext.jsx` é um contexto novo, no mesmo padrão do `ThemeContext` (estado em `localStorage`, chave `jes:preferences`), cobrindo `compactSidebar` e `notifyLiveMatches`. Registrado em `main.jsx` (dentro de `AuthProvider`, envolvendo `<App />`).
- `pages/admin/Perfil.jsx`: dois cards (dados do perfil / trocar senha), cada um com seu próprio formulário e validação — trocar senha exige confirmar a senha atual (backend também valida isso).
- `pages/admin/Configuracoes.jsx`: toggles para tema, menu compacto e notificação de partidas ao vivo (usa um componente `Toggle` local — se um switch reutilizável for necessário em outras telas no futuro, vale promovê-lo para `components/ui/`).
- `pages/admin/Dashboard.jsx` foi ajustado para, a cada poll (20s, Sprint 10), comparar o feed de `recentActivity` com o timestamp mais recente já visto (`useRef`) e, se `notifyLiveMatches` estiver ativo, notificar (toast + `Notification` do navegador, se permitida) sobre partidas que entraram "em andamento" desde a última checagem. Não notifica na primeira carga (evita spam ao abrir a página com jogos já em andamento).

### Busca global e tratamento de erros (Sprint 14)
- `components/ui/ErrorState.jsx` (novo) — card de erro com "Tentar novamente", usado quando a *requisição* falha (diferente do estado vazio "nenhum registro", que a `Table`/cada página já tratava desde as sprints de CRUD). Aplicado em `Modalidades`, `Equipes`, `Jogos`, `Mvps` (todas admin) e `Dashboard`.
- **Bug real corrigido nesta sprint:** `Dashboard.jsx` não tinha nenhum `catch` no `fetchDashboard` desde a Sprint 13 — uma falha na chamada deixaria o spinner girando para sempre, sem nunca mostrar erro. Agora tem `catch` + `ErrorState`.
- Em telas com polling (Jogos, Dashboard), falha silenciosa **não** troca o conteúdo já carregado por um estado de erro — só a carga inicial/retry manual faz isso, para a tela não ficar piscando a cada poll que falhar.
- **Busca global** (`GET /api/busca?q=`, `backend/src/services/searchService.js`): cruza modalidades + equipes por nome, 5 resultados por domínio (originalmente incluía também "locais do mapa" como terceiro domínio — removido junto com toda a funcionalidade de Mapa da Escola, ver seção mais abaixo). Jogos ficaram de fora de propósito — não têm um "nome" próprio, e os filtros já existentes na tela de Jogos resolvem melhor esse caso. Frontend: `components/layout/GlobalSearch.jsx`, embutido na `Navbar` e visível **só para admin** (`{isAdmin && <GlobalSearch />}`); clicar num resultado navega para a listagem correspondente (não pré-abre o item em edição — ver PROJECT_RULES.md, seção 3.10, para a decisão de escopo).

### Refatoração e otimização (Sprint 15)
- **Code splitting estendido:** antes só `Dashboard` usava `React.lazy()` (por causa do `recharts`). Agora todas as páginas exclusivas de `/admin/*` são lazy (`routes/AppRoutes.jsx`), compartilhando um único `<Suspense>` (colocado num `<Route element={<Suspense>...<Outlet/></Suspense>}>` que envolve as rotas filhas, em vez de um por rota). Resultado prático (`npm run build`): o bundle principal caiu de ~468KB para ~415KB — cada página admin virou seu próprio chunk pequeno (3–12KB), baixado só quando o admin visita aquela tela. `Classificacao`/`Chaveamento` continuam com import estático — são usadas também nas rotas públicas, então já entrariam no bundle inicial de qualquer forma.
- **`hooks/useAdminListQuery.js` (novo):** extrai o trio `result`/`loading`/`error` + fetch, que se repetia quase idêntico em `Modalidades.jsx`, `Equipes.jsx` e `Mvps.jsx`. Aplicado nas três. **`Jogos.jsx` ficou de fora, de propósito** — tem uma segunda camada de polling silencioso com intervalo dinâmico (jogo ao vivo vs. parado) que não se encaixaria bem na API genérica do hook sem complicá-la para um único consumidor; refatorar aquela tela junto traria risco desproporcional ao ganho.
- **Escopo não coberto nesta sprint** (decisão consciente, não esquecimento): nenhuma mudança no backend (services/controllers/models já seguiam as convenções desde as primeiras sprints — auditoria não encontrou necessidade de mudança); nenhuma memoização nova além da que já existia (`useCallback` em `Jogos`/`Dashboard` para polling, `useMemo` em filtros client-side, Sprint 14) — as listas do projeto são pequenas o bastante (paginadas em 8 itens) para `React.memo` por linha não ter impacto perceptível hoje.

### Polimento final (Sprint 16)
- **Migrations validadas de verdade:** diferente de todas as sprints anteriores (que sempre usaram `sequelize.sync({force:true})` nos testes, pulando as migrations), a Sprint 16 rodou as 8 migrations reais em sequência (`up`) num SQLite zerado via `queryInterface`, conferiu que todas as tabelas esperadas existem (incluindo `bracket_position`), e depois rodou todos os `down()` em ordem reversa até o banco voltar a ficar vazio. Sem esse teste, um erro de sequência/dependência entre migrations só apareceria ao rodar `db:migrate` de verdade num banco novo — o que nenhuma sprint anterior havia verificado.
- **Smoke test end-to-end (novo):** um teste cobrindo o sistema inteiro integrado numa única passada — autenticação → modalidade → equipes com alunos aninhados → geração automática de confrontos (grupos) → validação de equipe-contra-si-mesma → placar → classificação refletindo o placar → geração de confronto eliminatório → chaveamento → MVP → Hall da Fama → Dashboard (contadores) → busca global cruzando domínios → atualização de perfil → bloqueio de exclusão por integridade referencial (equipe com MVP vinculado) → bloqueio de escrita sem autenticação. 16 checks, todos passando — diferente dos testes por sprint (que validam um domínio de cada vez), este é o único que teria pego uma regressão de integração entre sprints diferentes.
- **Bug de acessibilidade real corrigido:** `components/ui/Modal.jsx` não fechava com a tecla Escape e não gerenciava foco algum (não movia o foco para dentro ao abrir, não devolvia ao fechar, Tab podia vazar para o conteúdo coberto atrás do overlay). Corrigido com um `useEffect` que: fecha no Escape; foca o primeiro elemento focável do modal ao abrir; guarda e devolve o foco ao elemento que abriu o modal, ao fechar; e implementa um focus trap simples (Tab/Shift+Tab presos dentro do modal). Como `ConfirmDialog` é construído em cima de `Modal`, o ganho se propaga para todo diálogo de confirmação do sistema sem precisar tocar nele.
  - **⚠️ Regressão introduzida por essa própria correção, achada e corrigida logo depois (reportada pelo usuário):** a primeira versão colocava `onClose` nas dependências do `useEffect` de foco. Como toda página passa `onClose={() => setModalOpen(false)}` — uma função nova a cada render —, e digitar em qualquer campo do formulário já causa um re-render da página, o efeito era desmontado/remontado a **cada tecla digitada**, devolvendo o foco pra fora do input e, 50ms depois, focando automaticamente o primeiro elemento focável do modal — que por ordem do DOM era o botão de fechar (X), interrompendo a digitação e "marcando" o X. Corrigido guardando `onClose` num `ref` (efeito principal passou a depender só de `open`) e excluindo o botão "Fechar" da busca pelo primeiro elemento focável ao abrir. **Lição registrada em `PROJECT_RULES.md` (seção 6):** nunca colocar um callback prop instável na dependência de um efeito que gerencia foco/timers — preferir um `ref` atualizado em efeito separado.

### Bug pós-Sprint 16 #2: "Equipe não encontrada" ao cadastrar/editar equipe (reportado pelo usuário)

**Sintoma:** criar (ou editar) uma equipe pelo painel admin retornava erro 404 "Equipe não encontrada", mesmo com o payload correto — mas só em produção (MySQL), nunca nos testes com SQLite em memória feitos a cada sprint.

**Causa raiz:** `teamService.js` é o único service do projeto que usa `sequelize.transaction()` (Sprint 4, para criar/atualizar a equipe e sincronizar os alunos aninhados atomicamente). Tanto `create()` quanto `update()` terminavam a transação chamando `return getById(team.id)` para montar a resposta com `modality`/`students` populados — **mas sem passar `{ transaction }` para essa consulta**. No MySQL, com pool de conexões, uma query sem `{ transaction }` roda numa conexão separada da transação em aberto; como a transação ainda não tinha commitado, essa outra conexão simplesmente não enxergava a equipe recém-criada/atualizada ainda — `Team.findByPk` retornava `null`, e `getById` lançava "Equipe não encontrada". No SQLite em memória (usado em todos os testes de sprint), esse cenário nunca se manifestou, porque o dialeto/driver usado ali efetivamente serializa tudo numa única conexão — por isso o bug só apareceu quando o usuário testou contra o MySQL real.

**Correção:** `getById(id, options = {})` agora aceita `options` e repassa para `Team.findByPk(id, { ..., ...options })`; os dois pontos de chamada dentro das transações passaram a usar `getById(team.id, { transaction })` / `getById(id, { transaction })`.

**Lição registrada em `PROJECT_RULES.md` (seção 2, decisão 11):** dentro de um `sequelize.transaction()`, **toda** query — inclusive leituras de "releitura para resposta" como essa — precisa passar `{ transaction }` explicitamente, sem exceção. É um erro fácil de cometer (o código roda "certo" localmente com SQLite) e só aparece em produção.

### Bug pós-Sprint 16 #3: responsividade quebrada em várias telas (reportado pelo usuário)

**Sintoma:** as telas de cadastro de Modalidades/Equipes/Jogos (admin) e as páginas de Classificação/Chaveamento (públicas e admin) e MVPs (admin) não se adaptavam a telas pequenas — mesmo já usando os padrões corretos por página (`overflow-x-auto` nas tabelas largas, grids de formulário, etc., confirmados na auditoria da Sprint 16).

**Causa raiz — não estava nas páginas, estava no layout compartilhado:** `components/layout/MainLayout.jsx` tem `<div className="flex flex-1"><Sidebar/><main className="flex-1">...</main></div>`. O padrão CSS de um item flex é `min-width: auto` (não `0`) — na prática, isso significa que um filho flex **não encolhe abaixo do tamanho intrínseco do seu conteúdo**. Como várias páginas têm conteúdo intrinsecamente largo (tabelas com `min-w-[...]`, os cards de `w-56` lado a lado do chaveamento), o `<main>` era impedido de encolher, e o navegador expandia o `<body>` inteiro em vez de conter a rolagem dentro do `overflow-x-auto` de cada página — quebrando a responsividade mesmo em páginas que já seguiam os padrões certos. Isso afeta **todo** o layout autenticado/público de uma vez, por isso o sintoma apareceu em várias telas ao mesmo tempo (todas compartilham o mesmo `MainLayout`).

**Correção:**
1. `MainLayout.jsx`: `min-w-0` adicionado tanto no container flex quanto no `<main>` — a correção estrutural, que resolve a causa raiz para toda página presente e futura.
2. Como reforço (não a causa raiz, mas evita telas apertadas em formulários dentro de modais em celulares bem estreitos): grids rígidos de 2–3 colunas em formulários (`Jogos.jsx` × 3, `Mvps.jsx`, `OrganizarCampeonato.jsx`) passaram de `grid-cols-N` fixo para `grid-cols-1 sm:grid-cols-N` — empilham em telas muito pequenas e voltam a ficar lado a lado a partir de `sm:` (640px).

**Lição:** um problema de responsividade que se repete de forma idêntica em várias páginas não relacionadas é sinal de estar em um componente compartilhado (layout, wrapper), não em cada página individualmente — vale checar `MainLayout`/containers pais antes de mexer página por página.

---

### Remoção completa do Mapa da Escola (pós-Sprint 16, a pedido do usuário)

Diferente das seções acima (bugs), isto **não é uma correção — é uma remoção deliberada de funcionalidade**, pedida pelo usuário depois do roadmap original (Sprints 0–16) já concluído. Registrado aqui pelo mesmo motivo que os bugs: para quem retomar o projeto entender que o Mapa **existiu, funcionava, e foi removido de propósito** — não é um recurso esquecido pela metade.

**O que existia (Sprint 12) e foi removido por completo:**
- Backend: model `Location`, `locationService.js`, `locationController.js`, `locationRoutes.js`, rota `/api/mapa` (pública para leitura, admin para escrita), tabela `locations` (x/y percentuais 0–100, tipos quadra/ginásio/banheiro/bebedouro/hidratação).
- Frontend: página pública `pages/Mapa.jsx`, página admin `pages/admin/Mapa.jsx`, componente de ilustração `components/domain/SchoolMap.jsx`, `services/locationService.js`, constantes `LOCATION_TYPE_*` em `utils/constants.js`, item "Mapa da Escola" na Sidebar, card + botão na Home.
- O domínio "locais" na busca global (`GET /api/busca`), que cruzava modalidades + equipes + locais do mapa.

**Como foi removido (sem quebrar nada):**
1. **Backend:** os 4 arquivos do domínio Location foram deletados; a rota `router.use('/mapa', ...)` removida de `routes/index.js`; `searchService.js` reescrito sem o domínio "locais" (só modalidades + equipes agora). Nenhum outro model tinha FK para `Location` (verificado antes de remover), então não há integridade referencial para tratar.
2. **Migration:** seguindo a convenção do projeto ("nunca editar uma migration já aplicada — criar uma nova"), a tabela `locations` **não** foi removida apagando a migration `20260101000009-create-locations.js`. Em vez disso, uma nova migration `20260101000010-drop-locations.js` foi criada, com `up()` fazendo `dropTable('locations')` e `down()` recriando a tabela (para reversibilidade). Isso preserva o histórico de migrations íntegro tanto para quem já tinha rodado a 000009 quanto para uma instalação nova.
3. **Frontend:** os 4 arquivos de página/componente/service foram deletados; `AppRoutes.jsx` perdeu as rotas `/mapa` e `/admin/mapa` (e o lazy import); `Sidebar.jsx` perdeu o item de menu; `GlobalSearch.jsx` perdeu o grupo "Mapa da Escola" dos resultados; `Home.jsx` perdeu o card e o botão do hero; `constants.js` perdeu os `LOCATION_TYPE_*`.
4. **Validação:** as 10 migrations (incluindo a nova) foram testadas em sequência real, `up` e `down`, banco terminando vazio; um smoke test de regressão confirmou que `/api/mapa` retorna 404, o app sobe normalmente, modalidades/equipes continuam funcionando, e a busca global não tem mais a chave `"locais"` na resposta — 9 checks, todos passando. `npm run build` do frontend também validado (a página Mapa não aparece mais nos chunks gerados).

**Se o Mapa da Escola precisar voltar no futuro:** a forma mais limpa seria reverter esta remoção como uma "nova sprint" (recriar os arquivos, uma nova migration para recriar a tabela — não desfazer a 000010) em vez de tentar restaurar os arquivos antigos diretamente, já que o histórico de migrations já avançou.

---

## 8. Funcionalidades implementadas por sprint

| Sprint | Entregue |
|---|---|
| 0 | Estrutura de pastas, configs (Sequelize/MySQL, Vite/Tailwind), autenticação preparada (JWT), layouts base |
| 1 | Identidade visual completa, biblioteca de componentes UI, sistema de toasts, Home/Login/404/Dashboard(vazio) |
| 2 | Autenticação real (registro, login, bcrypt, JWT), `AuthContext`, `ProtectedRoute`, logout |
| 3 | CRUD de Modalidades (público lê, admin escreve), busca/filtro/ordenação/paginação |
| 4 | CRUD de Equipes com alunos aninhados (sincronização por diff), transações |
| 5 | CRUD de Jogos com todas as validações de confronto (equipe≠equipe, conflito local/hora, duplicidade) |
| 6 | Geração automática de confrontos (round-robin via método do círculo; sorteio eliminatório) |
| 7 | Placar em tempo real: endpoint `PATCH .../placar`, polling no frontend (`usePolling`), `ScoreUpdateModal` |
| 8 | Classificação automática (calculada, nunca persistida), critérios de desempate completos |
| 9 | Chaveamento com avanço automático de vencedores entre fases (`bracketPosition` + `bracketAdvancement.js`) |
| 10 | Dashboard administrativo real: contadores, 3 gráficos (Recharts), feed de atividades recentes |
| 11 | Sistema de MVP por modalidade + Hall da Fama público, com proteção de integridade referencial |
| 12 | ~~Mapa da Escola: CRUD admin (posicionamento por clique) + página pública interativa, sobre ilustração SVG própria (`SchoolMap.jsx`)~~ — **implementada e depois removida por completo a pedido do usuário** (ver seção dedicada mais abaixo) |
| 13 | Perfil (nome/e-mail/avatar/senha via `PUT /auth/me`) + Configurações (tema, menu compacto, notificação de partidas ao vivo), com `PreferencesContext` em `localStorage` |
| 14 | Busca global (`GET /busca`, modalidades/equipes — na época incluía o Mapa também) + `ErrorState` reutilizável aplicado a todas as listagens admin e ao Dashboard (incluindo correção de um bug real de tratamento de erro ausente) |
| 15 | Code splitting de todas as páginas `/admin/*` (bundle inicial ~11% menor) + hook `useAdminListQuery` reduzindo duplicação em Modalidades/Equipes/MVPs |
| 16 | Polimento final: migrations reais validadas (up/down em sequência), smoke test end-to-end (16 checks, todos os domínios integrados), correção de acessibilidade no `Modal.jsx` (Escape, foco, focus trap), auditoria de formulários/responsividade/`aria-label` sem novos achados |

**Roadmap original (Sprints 0–16) 100% concluído.**

---

## 9. Sprint 16 concluída — o que foi feito e sugestões para além do roadmap

A Sprint 16 fechou o roadmap original (0–16). Resumo do que foi entregue (detalhes completos na seção 7, subseção "Polimento final"):

1. **Migrations reais validadas** (`up`/`down`, em sequência, banco zerado) — nunca testado dessa forma antes.
2. **Smoke test end-to-end** com 16 checks cobrindo todos os domínios integrados numa única passada.
3. **Bug de acessibilidade corrigido** em `Modal.jsx` (Escape, gerenciamento de foco, focus trap) — beneficia todo diálogo do sistema.
4. **Auditoria de formulários, responsividade e `aria-label`** — sem novos achados; os padrões das sprints anteriores já cobriam bem esses pontos.

Nenhum bug funcional foi encontrado durante a auditoria além do já corrigido — o sistema chega ao fim do roadmap num estado íntegro e testado.

**Não há mais nenhuma sprint pendente no plano original.** Se o projeto continuar evoluindo a partir daqui, algumas sugestões de próximos passos (fora do escopo das 17 sprints originais):

- **Testar com MySQL real** (não só SQLite): todas as sprints foram validadas com SQLite em memória por não haver MySQL disponível no ambiente de desenvolvimento — vale rodar `npm run db:migrate` + o smoke test manualmente contra um MySQL de verdade antes de um primeiro deploy em produção, para eliminar qualquer diferença sutil de dialeto (tipos, collation, etc.) entre SQLite e MySQL.
- **Upload de arquivos:** hoje fotos (aluno, MVP, avatar de usuário) são só campos de URL (decisão consciente, ver seção 2, item 7) — se o projeto crescer, um serviço de upload (S3, Cloudinary, ou armazenamento local) seria o próximo passo natural.
- **Testes automatizados permanentes:** os testes de cada sprint (`test_*.js`) foram sempre escritos, rodados e **apagados** ad-hoc (ver seção 4) — se o projeto for mantido a longo prazo, vale transformar esses scripts num suite de testes de verdade (Jest/Vitest) que fique no repositório, em vez de descartável a cada sprint.
- **CI/CD:** não há pipeline de integração contínua configurado — rodar as migrations + smoke test automaticamente a cada push seria uma extensão natural do que a Sprint 16 validou manualmente.

---

## 10. Convenções de código (resumo rápido para manter consistência)

- **Backend:** `routes/` fino (só validação de HTTP + delegação) → `controllers/` finos (try/catch + chamar service) → `services/` com toda a lógica de negócio, sempre lançando `HttpError` → `models/` só definição de schema + `associate()`. Nomenclatura: arquivos de serviço/controller em `camelCase`, models em `PascalCase`.
- **Migrations:** sempre com `up`/`down`, nomeadas `YYYYMMDDHHMMSS-descricao.js`, nunca editar uma migration já "aplicada" em testes anteriores — criar uma nova.
- **Frontend:** todo componente de UI reutilizável entra em `components/ui/`; componente acoplado a um domínio específico (ex: `ScoreUpdateModal`) entra em `components/domain/`; toda chamada de API passa por um `services/xService.js` dedicado.
- **Padrão de resposta HTTP:** sempre `{ success, data }` ou `{ success: false, message }` — nunca retornar o objeto Sequelize cru sem passar pelo `toJSON()`/atributos selecionados quando há dados sensíveis (ver `User.toSafeJSON()`).
- **Toasts:** sempre usar `useToast()` para feedback de sucesso/erro em ações administrativas — nunca `alert()`/`console.log` como feedback ao usuário.
- **Cor/ícone de status de jogo:** sempre reaproveitar `STATUS_BADGE_VARIANT`/`STATUS_LABEL` de `frontend/src/utils/constants.js`, nunca redefinir localmente numa página.

---

## 11. Primeira mensagem sugerida para retomar

**O roadmap original (Sprints 0–16) está 100% concluído** — não há uma "próxima sprint" para pedir. Se o projeto continuar evoluindo, ao abrir uma nova conversa a forma mais direta de retomar é apontar para este documento (ou colar o conteúdo dele) e descrever a nova funcionalidade/mudança desejada diretamente, já citando este handoff como contexto — a seção 9 lista algumas sugestões de próximos passos fora do roadmap original (testes com MySQL real, upload de arquivos, testes automatizados permanentes, CI/CD) caso nenhuma direção específica já esteja definida.
