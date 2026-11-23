# XOUD PLAY — plano técnico e de produto

## Diagnóstico inicial

O projeto foi inicializado como uma aplicação Web React + Express + tRPC + Drizzle ORM sobre MySQL gerenciado. O starter continha somente autenticação Manus OAuth, tabela `users`, rota `/`, página de exemplo e componentes Radix/Tailwind. Não havia Market, Feed, Chat, perfil, modelo de dados de produto ou funcionalidades persistentes além do usuário.

A implementação seguirá incrementalmente sobre essa base, preservando o fluxo OAuth, a proteção de procedimentos tRPC e o health check existentes.

## Escopo desta primeira entrega funcional

Construir um núcleo navegável e persistente do XOUD PLAY com:

- dashboard Início com visão geral e atalhos;
- XOUD Market com listagem, busca, filtros, ordenação, detalhes e favoritos;
- fluxo Anunciar com validação de campos, persistência e status;
- XOUD Feed separado do Market, com publicação, curtidas, comentários e categorias;
- Chat com conversas e mensagens persistentes, usando polling curto como equivalente inicial ao tempo real até a adoção de WebSocket;
- Meu XOUD com perfil, nível, XP, abas e anúncios do usuário;
- notificações persistentes para ações centrais;
- autenticação real via Manus OAuth, com acesso público de leitura e ações pessoais protegidas;
- painel administrativo inicial somente para usuários `admin`, com visão de anúncios e publicações pendentes;
- testes unitários e checagem de tipos/build.

Pagamentos, compra protegida, verificação de identidade, SMS/e-mail transacional, upload binário e WebSocket de produção ficam com contratos e pontos de integração explícitos, sem simulação enganosa.

## Arquitetura de implementação

### Frontend

React 19 com Wouter para rotas, TanStack Query via tRPC, Tailwind CSS 4 e Lucide. A interface será clara, premium e responsiva: shell com sidebar no desktop e barra inferior no mobile; cards brancos sobre lilás muito claro; roxo profundo e violeta usados como marca; gradientes somente em superfícies de destaque.

### Backend

Express + tRPC. Procedimentos públicos somente para leitura; `protectedProcedure` para criação e ações pessoais; `adminProcedure` para moderação. Zod validará entradas no servidor. O usuário autenticado vem do OAuth Manus e é vinculado ao registro `users` por `openId`.

### Banco de dados

Drizzle/MySQL relacional com tabelas para perfis, categorias, anúncios, imagens lógicas, favoritos, publicações, curtidas, comentários, follows, conversas, mensagens, notificações e eventos de XP. Índices e chaves únicas evitam duplicidade e permitem paginação. Migrações serão geradas e aplicadas pelo fluxo `db:push`.

### Persistência e integração

Os registros de negócio serão salvos no banco gerenciado. Anúncios e posts públicos podem ser criados sem login apenas para leitura; criar, favoritar, comentar, conversar e administrar exigirá sessão. A camada de pagamento não liberará pedido algum: terá somente documentação de variáveis e estado `not_configured` até um provedor de marketplace ser escolhido.

## Estrutura principal

- `client/src/App.tsx`: shell, navegação e roteamento.
- `client/src/pages/Home.tsx`: telas do núcleo do produto.
- `client/src/index.css`: tokens visuais XOUD e responsividade.
- `server/routers.ts`: contratos tRPC.
- `server/db.ts`: consultas e mutações Drizzle.
- `drizzle/schema.ts`: entidades e relações.
- `public/manus-routes.json`: manifesto de rotas do Webdev.
- `plan.md` e `TODO.md`: decisões e entregáveis verificáveis.

## Design do XOUD PLAY

### Movimento visual

**Neo-arcade editorial** (0,06): uma plataforma gamer clara com recortes de interface de HUD, cartões de inventário e acentos roxos, evitando o clichê de dashboard escuro.

**Galeria violeta premium** (0,04): layout arejado, branco/lilás e roxo profundo com destaque para fotografia de produto e perfil.

**Arena modular** (0,08): blocos mais densos e contrastados, com navegação de jogo e microestados de progressão.

Escolha: **Neo-arcade editorial**.

### Princípios

1. Clareza antes da decoração: cada card tem uma ação principal e um estado explícito.
2. Energia controlada: violeta e gradientes marcam momentos importantes, não toda a tela.
3. Comunidade em primeiro plano: avatares, reputação e níveis dão contexto humano.
4. Responsividade de verdade: a estrutura se reorganiza, não apenas encolhe.

### Filosofia de cor

O branco mantém o produto acessível e confiável para compras; o lilás cria uma base calma para navegar; o roxo profundo dá autoridade à marca; violeta e rosa são usados como energia gamer em badges, progressão e chamadas.

### Layout paradigm

Uma moldura lateral persistente conduz a experiência no desktop. O conteúdo é organizado por faixas editoriais assimétricas: uma área de boas-vindas e progresso, seguida por módulos de mercado/comunidade, com o contexto do usuário sempre visível sem transformar a página em um grid rígido.

### Elementos assinatura

- marca XOUD com “X” angular e brilho violeta;
- badges de nível em formato de pílula com barra de XP;
- cartões de anúncio com pequena etiqueta “Compra protegida” e metadados compactos.

### Interação e animação

Ações importantes têm hover de 150–200ms, elevação discreta e foco visível. Cards entram sem deslocamentos exagerados; estados de sucesso usam brilho violeta curto. Não haverá autoplay ou animação que prejudique leitura.

### Tipografia

Usar `Inter` como família funcional, com títulos em peso 800 e textos em 400–600. Valores, níveis e métricas terão tracking ligeiramente fechado; microcopy usará frases curtas e diretas.

### Essência da marca

XOUD PLAY é o espaço onde gamers compram, compartilham e evoluem com reputação verificável. Personalidade: **confiável, vibrante, comunitária**.

### Voz

CTAs são objetivos e convidativos: “Encontrar meu próximo upgrade” e “Compartilhe seu setup”. Evitar frases vazias; estados vazios explicam o próximo passo.

### Wordmark e cor proprietária

O wordmark combina XOUD em caixa alta com o X angular como ícone. A cor proprietária é `#6D28D9` (violeta XOUD), apoiada por `#28104F` e `#F7F3FF`.

## Fluxo de build e entrega

1. Implementar schema e consultas.
2. Gerar/aplicar migração.
3. Implementar rotas tRPC públicas/protegidas.
4. Implementar shell e telas responsivas.
5. Declarar dev server e validar HTTP/manifesto.
6. Rodar `pnpm check`, `pnpm test` e `pnpm build`.
7. Corrigir erros reais observados.
8. Salvar checkpoint no `origin/main`.

## Pendências externas

- provedor de pagamento marketplace e webhooks autenticados;
- provedor de SMS/e-mail transacional;
- provedor de verificação de identidade;
- política jurídica revisada (LGPD, termos, comunidade);
- storage binário por upload presignado quando o backend de mídia for ativado;
- WebSocket/Redis dedicado para escala horizontal do Chat.

## Evolução — XOUD ID e Membership

A segunda fase preserva o Manus OAuth como autenticação oficial da aplicação. A tela `/login` apresenta o XOUD ID com uma experiência própria, mas não cria um segundo sistema de e-mail/senha, código de verificação ou recuperação paralela: essas responsabilidades permanecem no provedor Manus, conforme o contrato de autenticação do Webdev. A sessão continua sendo a sessão real `webdev_app_session`, validada no servidor.

O Membership agora possui catálogo relacional para XOUD PRIME e WEPLUSS, ciclos mensal/anual, preço configurável pelo administrador, benefícios declarados, status de assinatura e histórico de eventos. O Stripe foi habilitado em sandbox e o webhook do Preview foi conectado. `server/stripe.ts` cria Checkout Sessions no servidor, envia apenas metadados necessários, valida assinatura do webhook com o corpo bruto, deduplica eventos em `paymentEvents` e somente então ativa ou atualiza `subscriptions`. Cancelamento é solicitado ao Stripe para o fim do período e persistido localmente. Nenhum benefício é liberado pelo clique ou pela URL de retorno.

O redesenho utiliza uma composição editorial neo-arcade: Login em duas áreas no desktop e vertical no mobile; Membership com hero premium, cards Prime/WePluss, comparação e estados explícitos; Meu XOUD com a aba Minha assinatura; painel admin com preços e ativação por plano. Breakpoints adicionais foram aplicados para smartphone, tablet e desktop sem esticar o conteúdo em monitores largos.

A estrutura adicional é: `server/stripe.ts` para Checkout, assinatura e webhook; `membershipPlans`, `subscriptions` e `paymentEvents` em `drizzle/schema.ts`; procedimentos `membership.*` e `admin.*MembershipPlan` em `server/routers.ts`; `LoginView`, `MembershipView`, `SubscriptionPanel` e `AdminMembershipPlans` em `client/src/pages/Home.tsx`; e as superfícies responsivas correspondentes em `client/src/index.css`.
