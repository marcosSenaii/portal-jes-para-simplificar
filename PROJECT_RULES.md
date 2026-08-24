# PROJECT_RULES.md — Portal JES

Documento de referência oficial com todas as regras de negócio, entidades, permissões e convenções do **Portal JES** (sistema de gerenciamento dos Jogos Estudantis SESI). Este arquivo deve ser consultado em todas as sprints para manter consistência entre frontend e backend.

---

## 1. Visão Geral

O Portal JES substitui o aplicativo Copa Fácil, centralizando toda a organização dos Jogos Estudantis SESI: modalidades, equipes, jogos, placares, classificação, chaveamento e MVPs — em uma plataforma web moderna, responsiva e em tempo real.

---

## 2. Perfis de Acesso

### 2.1 Usuário (padrão)
Acesso somente leitura:
- Visualizar modalidades, equipes, jogos, confrontos, chaveamento e classificação.
- Consultar horários e locais das partidas.
- Consultar o Hall da Fama (MVPs).
- Usar a busca global.

### 2.2 Administrador
Todas as permissões do Usuário, mais:
- CRUD completo de modalidades, equipes, jogos.
- Geração automática ou manual de confrontos.
- Atualização de placares em tempo real.
- Alteração de local/horário/equipes de uma partida.
- Eleição de MVP por modalidade.
- Visualização do dashboard administrativo (estatísticas e gráficos).
- Edição do próprio perfil (nome, e-mail, senha, foto).

### 2.3 Regras de Autenticação
- Autenticação via **JWT** (token enviado no header `Authorization: Bearer <token>`).
- Senhas armazenadas com hash **bcrypt** (nunca em texto plano).
- Toda rota administrativa (`/api/admin/*` ou equivalente) protegida por middleware de autenticação + autorização (`role = admin`).
- Rotas de leitura pública/usuário exigem apenas autenticação básica (ou podem ser públicas, a definir sprint a sprint).
- Token expira conforme `JWT_EXPIRES_IN` (padrão 1 dia); a sessão é encerrada automaticamente no frontend ao expirar (interceptor Axios trata respostas 401).

**Endpoints (implementados na Sprint 2):**

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/api/auth/register` | Público | Cria um novo usuário (sempre com `role: user`). |
| POST | `/api/auth/login` | Público | Autentica e retorna `{ user, token }`. |
| GET | `/api/auth/me` | Autenticado | Retorna os dados do usuário logado. |
| PUT | `/api/auth/me` | Autenticado | Atualiza o próprio perfil (`name`, `email`, `avatar`) e, opcionalmente, a senha (`currentPassword` + `newPassword`, implementado na Sprint 13 — ver seção 3.9). |
| GET | `/api/busca?q=` | Público | Busca global por nome, cruzando modalidades e equipes (implementado na Sprint 14 — ver seção 3.10). |

- O cadastro público (`/register`) sempre cria contas com perfil **user** (visualização). A promoção para **admin** é feita manualmente (seeder ou diretamente no banco), para garantir que apenas pessoas de confiança administrem o campeonato.
- Um administrador padrão é criado via seeder para o primeiro acesso — ver `backend/src/database/seeders/`. Credenciais em ambiente de desenvolvimento: `admin@jes.sesi.br` / `admin123` (trocar em produção).

---

## 3. Entidades e Regras de Negócio

### 3.1 Usuário (User)
| Campo | Tipo | Regra |
|---|---|---|
| id | INTEGER (PK) | auto-incremento |
| name | STRING | obrigatório |
| email | STRING | obrigatório, único, formato válido |
| password | STRING | obrigatório, armazenado com hash bcrypt |
| role | ENUM('user','admin') | default `user` |
| avatar | STRING (URL) | opcional |
| createdAt / updatedAt | DATETIME | automático (Sequelize timestamps) |

### 3.2 Modalidade (Sport/Modality)
| Campo | Tipo | Regra |
|---|---|---|
| id | INTEGER (PK) | auto-incremento |
| name | STRING | obrigatório |
| category | STRING | obrigatório (ex: Sub-15, Sub-17, Livre) |
| gender | ENUM('masculino','feminino','misto') | obrigatório |
| description | TEXT | opcional |

**Regras:**
- Apenas Administrador pode criar, editar ou excluir.
- Não permitir exclusão de modalidade que já possua jogos vinculados sem confirmação explícita (aviso de cascata).

**Endpoints (implementados na Sprint 3):**

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/modalidades` | Público | Lista com busca (`search`), filtro (`gender`, `category`), ordenação (`sortBy`, `order`) e paginação (`page`, `limit`). |
| GET | `/api/modalidades/:id` | Público | Detalhe de uma modalidade. |
| POST | `/api/modalidades` | Admin | Cria uma modalidade. |
| PUT | `/api/modalidades/:id` | Admin | Atualiza uma modalidade. |
| DELETE | `/api/modalidades/:id` | Admin | Remove uma modalidade. |

### 3.3 Equipe (Team)
| Campo | Tipo | Regra |
|---|---|---|
| id | INTEGER (PK) | auto-incremento |
| name | STRING | obrigatório |
| modalityId | INTEGER (FK) | obrigatório, referencia Modalidade |
| coachName | STRING | professor responsável, obrigatório |

**Aluno (Student)** — relacionado 1:N com Equipe:
| Campo | Tipo | Regra |
|---|---|---|
| id | INTEGER (PK) | auto-incremento |
| name | STRING | obrigatório |
| number | STRING/INTEGER | número do aluno, opcional |
| classroom | STRING | turma, opcional |
| photo | STRING (URL) | opcional |
| teamId | INTEGER (FK) | obrigatório |

**Regras:**
- Uma equipe pertence a exatamente uma modalidade.
- Uma equipe deve ter ao menos um professor responsável.
- Apenas Administrador pode gerenciar.

**Endpoints (implementados na Sprint 4):**

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/equipes` | Público | Lista com busca (`search`), filtro (`modalityId`), ordenação e paginação. Inclui modalidade e alunos. |
| GET | `/api/equipes/:id` | Público | Detalhe de uma equipe (com modalidade e alunos). |
| POST | `/api/equipes` | Admin | Cria uma equipe; aceita `students: []` aninhado. |
| PUT | `/api/equipes/:id` | Admin | Atualiza a equipe; sincroniza `students: []` (cria/atualiza/remove pelo `id`). |
| DELETE | `/api/equipes/:id` | Admin | Remove a equipe e, em cascata, seus alunos. |

**⚠️ Bug corrigido pós-Sprint 16 (reportado em produção, MySQL):** `create`/`update` rodam numa `sequelize.transaction()` (para criar/atualizar a equipe e sincronizar os alunos atomicamente) e, ao final, releem a equipe via `getById` para montar a resposta com `modality`/`students` populados. A releitura **precisa** passar `{ transaction }` — sem isso, no MySQL (pool de conexões), a query de releitura roda numa conexão diferente da transação ainda aberta e não enxerga a linha recém-criada/atualizada, retornando 404 "Equipe não encontrada". Não se manifestava nos testes com SQLite em memória (efetivamente uma única conexão). Ver `HANDOFF.md`, seção 2 (decisão 11), para a regra geral sobre transações no Sequelize.

### 3.4 Jogo / Partida (Match)
| Campo | Tipo | Regra |
|---|---|---|
| id | INTEGER (PK) | auto-incremento |
| modalityId | INTEGER (FK) | obrigatório |
| teamAId | INTEGER (FK) | obrigatório |
| teamBId | INTEGER (FK) | obrigatório |
| location | STRING | obrigatório (quadra/ginásio) |
| date | DATE | obrigatório |
| time | TIME | obrigatório |
| phase | ENUM('grupos','oitavas','quartas','semifinal','final') | default `grupos` |
| status | ENUM('agendado','em_andamento','finalizado') | default `agendado` |
| scoreA | INTEGER | default `null` (preenchido ao finalizar) |
| scoreB | INTEGER | default `null` |

**Regras de validação:**
- `teamAId` **≠** `teamBId` (equipe não pode jogar contra si mesma).
- Não permitir duas partidas com o **mesmo local, data e horário** (conflito de quadra).
- Não permitir partidas duplicadas (mesmas equipes, mesma modalidade, mesma fase, mesma data).
- Equipes de um confronto devem pertencer à mesma modalidade do jogo.

**Endpoints (implementados na Sprint 5):**

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/jogos` | Público | Lista com filtro (`modalityId`, `teamId`, `status`, `phase`, `date`), ordenação e paginação. Inclui modalidade, equipe A e equipe B. |
| GET | `/api/jogos/:id` | Público | Detalhe de um jogo. |
| POST | `/api/jogos` | Admin | Cria um jogo (valida todas as regras acima). |
| PUT | `/api/jogos/:id` | Admin | Atualiza um jogo (revalida as regras contra o estado final). |
| DELETE | `/api/jogos/:id` | Admin | Remove um jogo. |

**Geração automática de confrontos (Sprint 6):**

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/api/jogos/gerar-confrontos` | Admin | Gera confrontos automaticamente para uma modalidade. |

Parâmetros: `modalityId`, `type` (`grupos` = todos contra todos / `eliminatoria` = sorteio de pares), `teamIds` (opcional — padrão: todas as equipes da modalidade), `locations` (array de locais, usados em rodízio para paralelizar os jogos), `date`, `startTime`, `intervalMinutes` (padrão 30), `phase` (obrigatório apenas para `eliminatoria`).

- **Fase de grupos**: usa o método do círculo (round-robin) — cada equipe enfrenta todas as outras exatamente uma vez, distribuído em rodadas.
- **Eliminatória**: sorteio aleatório dos pares para a fase informada; com número ímpar de equipes, uma fica sem confronto (`byeTeamId` na resposta) para avanço/posicionamento manual.
- Os confrontos gerados são distribuídos pelos locais/horários informados sem conflitos **entre si**, mas cada um ainda passa pela validação completa de criação (equipes, duplicidade, conflito com jogos já existentes no banco). Partidas rejeitadas entram em `skipped` (com o motivo) e não interrompem a geração das demais — resposta: `{ created: [], skipped: [], byeTeamId, totalGenerated }`.
- A organização **manual** de confrontos (alterar equipes, local ou horário) reutiliza o CRUD de Jogos da Sprint 5 (`PUT /api/jogos/:id`).

### 3.5 Classificação (Standings) — calculada, não persistida diretamente
Critérios de ordenação (nesta prioridade):
1. Pontos (vitória = 3, empate = 1, derrota = 0 — regra padrão, ajustável por modalidade se necessário)
2. Número de vitórias
3. Saldo de gols (gols marcados − gols sofridos)
4. Gols marcados
5. Gols sofridos (menor é melhor, como critério de desempate final)

A classificação é **recalculada automaticamente** sempre que um placar é lançado/alterado.

**Endpoint (implementado na Sprint 8):**

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/classificacao?modalityId=` | Público | Retorna a tabela calculada em tempo real a partir dos jogos **finalizados da fase de grupos** daquela modalidade. |

- Times sem nenhuma partida finalizada aparecem com todos os contadores zerados (posição por ordem alfabética, já que não há ainda o que desempatar).
- Jogos de fases eliminatórias (oitavas/quartas/semifinal/final) **não** entram no cálculo — eles alimentam apenas o Chaveamento (Sprint 9).
- Não há endpoint de escrita: a tabela nunca é persistida, é sempre derivada de `GET /api/jogos` no momento da consulta.
- No frontend, a página `Classificacao.jsx` é compartilhada entre a rota pública (`/classificacao`) e a administrativa (`/admin/classificacao`) e usa o hook `usePolling` (a cada 15s) para se manter atualizada sozinha.

### 3.6 Chaveamento (Bracket) — derivado dos jogos da fase eliminatória
- Fases possíveis: Oitavas, Quartas, Semifinal, Final (conforme quantidade de equipes).
- Atualizado automaticamente quando os resultados das partidas da fase são registrados.
- Vencedor de cada confronto avança automaticamente para a fase seguinte.

**Regra de avanço automático (implementada na Sprint 9):**
- Cada jogo de fase eliminatória recebe uma `bracketPosition` sequencial (0, 1, 2, ...) dentro da sua fase — atribuída automaticamente ao criar o jogo (seja manualmente ou pela geração automática da Sprint 6).
- Os jogos são pareados por posição: vencedores das posições 0 e 1 se enfrentam na posição 0 da fase seguinte; 2 e 3 na posição 1; e assim por diante.
- Ao finalizar um jogo (`PATCH /api/jogos/:id/placar`) com um vencedor definido (placar sem empate), o backend verifica se o "par" da fase já também foi finalizado; se sim, cria (ou realinha, se ainda "agendado") automaticamente o jogo da fase seguinte com os dois vencedores — reaproveitando local/data de uma das partidas de origem (o administrador pode ajustar depois pela tela de Jogos).
- Empates em fase eliminatória **não** avançam automaticamente (não há definição de vencedor sem placar de desempate) — requer resolução manual.
- A operação é idempotente: reprocessar o mesmo resultado não duplica o jogo da fase seguinte.

**Endpoint:**

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/chaveamento?modalityId=` | Público | Retorna os jogos de cada fase eliminatória (oitavas/quartas/semifinal/final), ordenados por `bracketPosition`, com o vencedor de cada confronto já calculado e o campeão (se a final estiver decidida). |

### 3.7 MVP (Most Valuable Player)
| Campo | Tipo | Regra |
|---|---|---|
| id | INTEGER (PK) | auto-incremento |
| studentId | INTEGER (FK) | obrigatório, referencia Aluno — `ON DELETE RESTRICT` (preserva o histórico) |
| modalityId | INTEGER (FK) | obrigatório — `ON DELETE RESTRICT` |
| year | INTEGER | obrigatório (ano da edição) |
| edition | STRING | obrigatório (ex: "JES 2026") |
| justification | TEXT | opcional |

Nome, foto e equipe do MVP não são duplicados nesta tabela — são obtidos via `include` do Aluno (`student.name`, `student.photo`) e da Equipe (`student.team.name`), mantendo uma única fonte de verdade.

**Regras:**
- Um MVP é eleito por modalidade, ao final da competição daquela modalidade.
- O aluno eleito deve pertencer a uma equipe **daquela mesma modalidade**.
- Apenas Administrador pode eleger.
- Um único MVP por modalidade em cada edição (`UNIQUE(modality_id, edition)`) — não impede reeleger o mesmo aluno em edições diferentes.
- Não é possível excluir uma equipe (nem, em cascata, seus alunos) se um de seus alunos já foi eleito MVP em qualquer edição — a exclusão é bloqueada com uma mensagem clara (`teamService.remove`), preservando a integridade do Hall da Fama.
- O histórico de MVPs de edições anteriores é mantido permanentemente (Hall da Fama).

**Endpoints (implementados na Sprint 11):**

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/mvps` | Público | Lista o Hall da Fama, com filtro (`modalityId`, `year`, `edition`) e paginação, ordenado por ano/edição decrescente. |
| GET | `/api/mvps/:id` | Público | Detalhe de um MVP. |
| POST | `/api/mvps` | Admin | Elege um MVP (valida elegibilidade do aluno e unicidade da edição). |
| PUT | `/api/mvps/:id` | Admin | Atualiza um MVP. |
| DELETE | `/api/mvps/:id` | Admin | Remove um MVP do histórico. |

### 3.8 Mapa da Escola — REMOVIDO

A funcionalidade de Mapa da Escola (model `Location`, endpoints `/api/mapa`, páginas pública e admin, componente `SchoolMap.jsx`) foi implementada na Sprint 12 e **removida por completo a pedido do usuário** após a conclusão do roadmap original. Nada relacionado a ela existe mais no código: model, controller, service, rotas, migrations de criação da tabela `locations` (desfeitas por uma nova migration de remoção — nunca se edita uma migration já aplicada, ver seção 6), páginas, componente de ilustração do mapa, itens de menu/Home, e o domínio "locais" foi retirado da busca global (seção 3.10). Ver `HANDOFF.md` para o histórico completo dessa remoção (o que existia, o que foi apagado e por quê).

---

### 3.9 Perfil e Configurações (implementado na Sprint 13)

**Perfil** — qualquer usuário autenticado pode atualizar seus próprios dados via `PUT /api/auth/me`:
- `name`, `email`, `avatar` (URL — sem upload de arquivos, mesma decisão da Sprint 4/11) são opcionais e independentes entre si.
- `email` precisa continuar único (validado excluindo o próprio usuário).
- Trocar a senha exige `currentPassword` (validada contra o hash atual) **e** uma `newPassword` com ao menos 6 caracteres — nunca é possível trocar a senha sem confirmar a atual.
- O hash da nova senha é aplicado automaticamente pelo hook `beforeUpdate` do model `User` (já existente desde a Sprint 2) quando o campo `password` é alterado.

**Configurações (tema, menu compacto, notificações)** — decisão de arquitetura: assim como o tema (`ThemeContext`, decidido na Sprint 1), essas preferências são armazenadas em `localStorage` via `frontend/src/context/PreferencesContext.jsx`, e **não** em uma tabela no backend. Motivo: são ajustes de UI específicos do navegador/dispositivo em uso, sem necessidade real de sincronizar entre sessões/dispositivos, e sem informação sensível — criar uma tabela dedicada para isso seria complexidade desnecessária. Preferências disponíveis:
- **Tema claro/escuro** — já existia desde a Sprint 1; a tela de Configurações apenas expõe um toggle explícito (o botão da Navbar continua funcionando normalmente).
- **Menu lateral compacto** (`compactSidebar`) — alterna a Sidebar administrativa entre a versão completa (ícone + rótulo) e uma versão só com ícones, no desktop.
- **Notificar partidas ao vivo** (`notifyLiveMatches`) — quando ativado, o Dashboard (que já faz polling a cada 20s — Sprint 10) compara o feed de "atividades recentes" a cada atualização; ao detectar uma nova partida com status "em andamento" desde a última verificação, exibe um toast e, se o navegador tiver concedido permissão (`Notification.requestPermission()`, solicitada no momento em que a preferência é ativada), também dispara uma notificação nativa do navegador. Reaproveita o feed já existente de `dashboardService.getRecentActivity()` — nenhuma lógica nova no backend foi necessária.

---

### 3.10 Busca Global e Tratamento de Erros (implementado na Sprint 14)

**Busca global** — `GET /api/busca?q=` cruza dois domínios por nome: modalidades e equipes (até 5 resultados cada, `query` com 2+ caracteres). **Decisão de escopo:** jogos ficaram de fora de propósito — uma partida não tem um "nome" próprio (é sempre "Equipe A × Equipe B"), então buscar jogos por texto exigiria uma lógica bem diferente das outras buscas por nome; os filtros de modalidade/status já existentes na tela de Jogos cobrem esse caso de forma mais direta. (Locais do mapa também eram um domínio aqui, até a funcionalidade de Mapa da Escola ser removida por completo — ver seção 3.8.) No frontend, o campo fica na Navbar (`components/layout/GlobalSearch.jsx`), visível **apenas para administradores**, com resultados agrupados por domínio; clicar em um resultado navega para a listagem correspondente (`/admin/modalidades` ou `/admin/equipes`) — não abre o item já em edição, o que exigiria que cada página soubesse ler um parâmetro de URL para pré-selecionar um registro (deixado como possível melhoria futura, não essencial).

**Tratamento de erros consistente** — novo componente `components/ui/ErrorState.jsx`: card com ícone, mensagem e botão "Tentar novamente", usado quando a *requisição* falha (diferente do estado vazio de uma `Table`, que é para "não há registros"). Aplicado em todas as telas administrativas com listagem (Modalidades, Equipes, Jogos, MVPs) e no Dashboard. Nas telas com polling em segundo plano (Jogos, Dashboard), uma falha silenciosa **não** substitui os dados já carregados por um estado de erro — isso só acontece na carga inicial (ou em um retry manual), para não haver uma tela piscando entre conteúdo e erro a cada tentativa de poll que falhar.

---

## 4. Regras de Tempo Real

- Ao atualizar um placar, o sistema deve refletir automaticamente, **sem reload manual**, em:
  - Tabela de Classificação
  - Chaveamento
  - Histórico de partidas
  - Dashboard (contadores e gráficos)
- **Estratégia técnica (definida na Sprint 7): polling via Axios/Context**, sem WebSocket — mantém a stack simples (REST API, conforme "Stack obrigatória"). Hook reutilizável: `frontend/src/hooks/usePolling.js`.
  - A página pública de Jogos já usa esse hook: atualiza a cada 8s quando há alguma partida "em andamento", e a cada 30s caso contrário.
  - Classificação (Sprint 8), Chaveamento (Sprint 9) e Dashboard (Sprint 10) devem reutilizar o mesmo hook, já que todos são apenas **consultas derivadas** dos jogos (não há estado duplicado para sincronizar manualmente).
- **Endpoint dedicado de placar (Sprint 7):** `PATCH /api/jogos/:id/placar` (admin) — recebe `{ status?, scoreA?, scoreB? }`, separado do `PUT /api/jogos/:id` genérico para uma UX rápida durante a partida (sem precisar reenviar equipes/local/data). Exige placar de ambas as equipes para marcar como `finalizado`.

### 4.1 Dashboard Administrativo (implementado na Sprint 10)

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/dashboard` | Admin | Contadores, gráficos e atividades recentes, tudo agregado em uma única resposta. |

Resposta: `{ counters, countsByModality, matchesByDay, recentActivity }`.

- **`counters`**: modalidades cadastradas, equipes cadastradas, partidas realizadas/pendentes/em andamento.
- **`countsByModality`**: jogos e equipes por modalidade (alimenta os dois gráficos de barra).
- **`matchesByDay`**: partidas finalizadas por dia (últimos 14 dias com jogo registrado), para o gráfico de linha.
- **`recentActivity`**: feed simples derivado dos próprios registros (sem tabela de auditoria dedicada) — combina os jogos mais recentemente atualizados (placar/status) com as equipes e modalidades mais recentemente cadastradas, ordenado por data/hora, limitado a 8 itens.
- O painel é **exclusivo do administrador** (rota protegida por `authMiddleware` + `roleMiddleware('admin')`), diferente das demais consultas públicas (modalidades, equipes, jogos, classificação, chaveamento).
- No frontend, atualiza automaticamente a cada 20s via `usePolling`.

---

## 5. Regras de UI/UX

- Tema Claro e Escuro, com preferência persistida em `localStorage` (chave sugerida: `jes:theme`).
- Cores predominantes: **Azul** e **Verde Ciano**; modo escuro em tons azulados.
- Tipografia: **Poppins** ou **Inter**.
- Cantos arredondados, sombras suaves, microinterações, transições fluidas (Framer Motion).
- Totalmente responsivo (mobile, tablet, desktop). **Atenção (bug corrigido pós-Sprint 16):** o `<main>`/container flex de `MainLayout.jsx` precisa de `min-w-0` — sem isso, qualquer página com conteúdo intrinsecamente largo (tabela, chaveamento) impede o layout de encolher e quebra a responsividade do app inteiro, mesmo em páginas que já usam `overflow-x-auto` corretamente. Ver `HANDOFF.md`, seção 7 ("Bug pós-Sprint 16 #3"), para o diagnóstico completo. Grids de formulário com múltiplas colunas devem sempre usar `grid-cols-1 sm:grid-cols-N` (nunca `grid-cols-N` fixo), para empilhar em telas muito pequenas.
- Padrões obrigatórios em listagens administrativas: busca, paginação, ordenação, filtros.
- Ações destrutivas (exclusão) sempre exigem modal de confirmação.
- Carregamento assíncrono utiliza Skeleton Loading.
- Feedback de ações via Toasts (sucesso/erro).

---

## 6. Convenções Técnicas

### Frontend
- React + Vite, React Router DOM, Axios, Context API, React Icons, Framer Motion, Tailwind CSS.
- Estrutura de pastas: `components/`, `pages/`, `context/`, `hooks/`, `services/`, `routes/`, `utils/`, `styles/`.
- Nomenclatura de componentes em `PascalCase`; hooks customizados prefixados com `use`.
- Toda chamada HTTP passa pelo client central `services/api.js` (Axios).
- **Code splitting (Sprint 15):** todas as páginas exclusivas de `/admin/*` (Dashboard, Modalidades, Equipes, Jogos, Organizar Campeonato, MVPs, Perfil, Configurações) são carregadas via `React.lazy()` em `routes/AppRoutes.jsx`, compartilhando um único `<Suspense>`. Páginas usadas tanto no público quanto no admin (Classificação, Chaveamento) continuam com import estático — como já entram no bundle inicial pela rota pública, tornar o import "lazy" só para o lado admin não economizaria nada.
- **`hooks/useAdminListQuery.js` (Sprint 15):** encapsula o trio `result`/`loading`/`error` + a função de busca, repetido nas listagens administrativas paginadas mais simples (Modalidades, Equipes, MVPs). **Não usado em `Jogos.jsx`**, de propósito — aquela tela tem uma camada extra de polling silencioso com intervalo dinâmico (jogo ao vivo vs. parado) que não se encaixa bem no formato genérico do hook.
- **Acessibilidade do `Modal.jsx` (Sprint 16):** fecha com Escape, move o foco para dentro do modal ao abrir e devolve para o elemento que o abriu ao fechar, e prende o Tab dentro do modal enquanto aberto (focus trap). Como `ConfirmDialog` é construído em cima de `Modal`, o ganho vale para todos os diálogos de confirmação do sistema também — nenhuma mudança adicional foi necessária neles.
  - **Correção pós-Sprint 16:** a implementação original colocava `onClose` nas dependências do `useEffect` de foco. Como `onClose` normalmente é uma função inline nova a cada render da página (`onClose={() => setModalOpen(false)}`), e digitar em qualquer campo do formulário já causa um re-render, o efeito era desmontado/remontado a **cada tecla digitada** — devolvendo o foco para fora do campo e, em seguida, focando automaticamente o primeiro elemento focável do modal, que por ordem do DOM era o botão de fechar (X), interrompendo a digitação. Corrigido guardando a versão mais recente de `onClose` num `ref` (efeito principal agora depende só de `open`) e excluindo o botão "Fechar" da busca por primeiro elemento focável ao abrir. **Lição para futuras mudanças em `Modal.jsx`/hooks compartilhados:** nunca colocar um callback prop na dependência de um efeito que gerencia foco/timers de longa duração, a menos que o callback seja garantidamente estável (`useCallback` no chamador) — preferir um `ref` atualizado em efeito separado.

### Backend
- Node.js + Express + Sequelize + MySQL.
- Arquitetura em camadas: `routes/` → `controllers/` → `services/` → `models/`.
- `middlewares/` para autenticação, autorização e tratamento de erros.
- Nomenclatura de arquivos em `camelCase` (ex: `authController.js`); Models em `PascalCase` (ex: `User.js`).
- Variáveis de ambiente centralizadas via `.env` (nunca commitado — usar `.env.example` como referência).

### API
- Padrão REST, prefixo `/api`.
- Respostas de erro padronizadas: `{ "success": false, "message": "..." }`.
- Respostas de sucesso padronizadas: `{ "success": true, "data": ... }`.

---

## 7. Roadmap de Sprints (referência)

| Sprint | Entrega |
|---|---|
| 0 | Planejamento e arquitetura (estrutura de pastas, configs, sem funcionalidades) |
| 1 | Interface e identidade visual |
| 2 | Autenticação (JWT, bcrypt, proteção de rotas) |
| 3 | Modalidades (CRUD) |
| 4 | Equipes e Alunos (CRUD) |
| 5 | Jogos (CRUD + validações) |
| 6 | Organização dos campeonatos (confrontos automáticos/manuais) |
| 7 | Placar em tempo real |
| 8 | Tabela de classificação |
| 9 | Chaveamento |
| 10 | Dashboard administrativo |
| 11 | MVP / Hall da Fama |
| 12 | ~~Mapa da escola~~ (implementada, depois removida por completo a pedido do usuário — ver seção 3.8) |
| 13 | Perfil e configurações |
| 14 | Melhorias gerais (UX polish) |
| 15 | Refatoração e otimização |
| 16 | Polimento final |

---

> Este documento deve ser atualizado sempre que uma nova regra de negócio for definida em sprints futuras.
