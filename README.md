# XOUD PLAY

A XOUD PLAY é uma plataforma gamer com marketplace, comunidade, perfis, vendedores autorizados e recursos de administração.

## Arquitetura

O projeto usa **React 19 + Vite + TypeScript** no cliente e **Express + tRPC 11** no servidor. As procedures tRPC são os contratos tipados entre a interface e o backend. O banco usa **Drizzle ORM** com MySQL/TiDB e a autenticação local usa sessão em cookie seguro; cadastro, confirmação de email e recuperação são implementados no servidor.

A estrutura principal é:

| Área | Responsabilidade |
|---|---|
| `client/src/pages` | Home, marketplace, feed, autenticação, seller e admin |
| `client/src/components` | Componentes de navegação e UI reutilizáveis |
| `client/src/index.css` | Tokens e identidade visual XOUD PLAY |
| `server/routers.ts` | Procedures públicas, protegidas, seller e admin |
| `server/db.ts` | Consultas e comandos Drizzle reutilizáveis |
| `drizzle/schema.ts` | Modelo persistente inicial |
| `server/storage.ts` | Storage S3 privado fornecido pelo WebDev |
| `server/_core` | Infraestrutura do template: OAuth, contexto, tRPC e servidor |

## Escopo funcional desta entrega

A home possui hero de conversão, mascote da plataforma construído em CSS, categorias, vitrine e chamadas para comunidade. O marketplace possui busca, filtros por jogo e categoria, ordenação, estado vazio honesto, detalhe do item e favoritos com autenticação. O Feed possui composer protegido, listagem paginada via backend, curtidas, estados vazios e navegação de comunidade. O painel de vendedor possui candidatura com validação server-side de maioridade, status de verificação, roadmap operacional e bloqueio de recursos de venda antes da aprovação. O console admin possui acesso protegido por role e indicadores operacionais.

Mensagens persistem no banco, atualizam periodicamente, mostram mensagens não lidas e oferecem bloqueio e denúncia. As preferências de notificações são armazenadas por conta. Favoritos, perfil de vendedor e documentos legais ainda precisam dos respectivos fluxos completos antes da operação comercial.

## Roles e autorização

Os papéis persistidos são `user`, `seller_pending`, `seller`, `moderator` e `admin`. A role nunca é aceita do frontend. O servidor valida a sessão em `protectedProcedure`, a role em `adminProcedure` e a combinação de role, `verificationStatus = approved` e `accountStatus = active` no `sellerProcedure`.

Uma conta comum não consegue criar anúncio mesmo chamando a API manualmente. O usuário vendedor não consegue se autoaprovar e o administrador não pode ser criado pelo frontend. A role inicial de administrador é atribuída apenas pelo fluxo de autenticação do owner ou por operação administrativa autorizada no banco.

## Banco de dados

O schema possui tabelas para `users`, `profiles`, `sellerProfiles`, `sellerDocuments`, `categories`, `products`, `productMedia`, `favorites`, `carts`, `cartItems`, `orders`, `orderItems`, `posts`, `postLikes`, `postComments`, `followers`, `notifications`, `reports` e `auditLogs`. Índices de catálogo, feed, notificações e documentos foram incluídos para apoiar paginação e consultas por status.

As migrações ficam em `drizzle/` e o diário Drizzle registra a sequência aplicada. A nova migração `0012_account_notifications_and_user_blocks.sql` adiciona preferências sincronizadas de notificações e bloqueios de usuários.

## Vendedores e verificação

O cadastro inicial exige nome legal, data de nascimento e os quatro últimos dígitos do CPF. O backend rejeita candidaturas abaixo de 18 anos e mantém o status como pendente. Documentos completos, selfie, prova de vida e reconhecimento facial devem ser conectados a um provedor KYC apropriado antes do uso comercial. A XOUD PLAY não armazena biometria diretamente na aplicação e não exibe documentos no perfil público.

O status `seller_pending` não pode publicar anúncios. Somente a combinação de `seller`, `approved` e `active` habilita a procedure de criação de produto, cujo anúncio começa em `pending_review`.

## Pagamentos e pedidos

O schema já reserva pedidos, itens, status de entrega e repasse, mas o gateway de pagamento ainda não foi configurado nesta sessão. Nenhum botão promete cobrança real; a interface informa “Gateway de pagamento pendente de configuração oficial”. Antes de ativar pagamentos, é necessário escolher e conectar um provedor, definir webhooks, idempotência, antifraude, disputa, reembolso e regras de liberação de repasse.

Dados sensíveis de cartão não devem ser armazenados no banco da XOUD PLAY.

## Storage e privacidade

Arquivos de documentos e mídias devem ser enviados pelo backend usando `storagePut` e armazenados apenas como referência de storage no banco. O storage do WebDev é privado e serve URLs via `/manus-storage/`. Para documentos de verificação, a camada de autorização deve gerar URL assinada somente para o próprio usuário ou para administrador autorizado e registrar acessos quando esse fluxo for concluído.

## Roblox

A plataforma não pede senha do Roblox, não armazena credenciais do Roblox e não simula chamadas de API. A integração deve utilizar apenas métodos oficiais e permitidos, com variáveis de ambiente e consentimento explícito quando um provedor oficial estiver disponível. O aviso de não afiliação aparece na tela de autenticação.

## Segurança e LGPD

A autenticação local usa senha com scrypt, cookie de sessão assinado, limite de tentativas, códigos de uso único de 8 dígitos com expiração para confirmar email, autorizar responsável e recuperar senha. A senha redefinida invalida as sessões existentes. Cada login bem-sucedido gera um aviso por email. Para menores de 18 anos, o email da conta e a autorização do responsável precisam ser confirmados antes da ativação. Dados pessoais públicos devem ser limitados ao perfil e nunca incluir CPF, documentos, endereço completo ou dados de pagamento. Antes da operação comercial, ainda devem ser avaliados 2FA para vendedores/admins, consentimentos versionados, retenção e exportação/exclusão de dados.

## Comandos

```bash
pnpm check       # TypeScript
pnpm test        # Vitest
pnpm build       # Vite + bundle Express
pnpm dev         # servidor de desenvolvimento
```

## Banco e autenticação locais

O desenvolvimento local usa MariaDB em `127.0.0.1:3307`, no banco `xoud_play_local`. A configuração da conexão e o segredo de sessão ficam em `.env`, ignorado pelo Git. Os dados do servidor MariaDB local ficam em `.local-db/`, também ignorado.

Se o servidor MariaDB local não estiver iniciado, rode em um terminal:

```powershell
mariadbd --defaults-file=<caminho-da-configuracao-local> --console
```

O login local usa email e senha; as senhas são guardadas com scrypt. Confirmação, consentimento do responsável, recuperação e alertas de acesso usam Resend.

## Variáveis de ambiente

Para desenvolvimento local, `DATABASE_URL` e `JWT_SECRET` são carregados de `.env`. Configure `RESEND_API_KEY` e `EMAIL_FROM` com uma chave e remetente verificado no Resend. `APP_BASE_URL` deve apontar para o endereço público da aplicação; no desenvolvimento local, use `http://127.0.0.1:3000`. Sem a chave e o remetente, o app não cria contas novas nem envia alertas. O login local não precisa de `VITE_APP_ID`, `OAUTH_SERVER_URL` ou `VITE_OAUTH_PORTAL_URL`. As variáveis `OWNER_OPEN_ID`, `BUILT_IN_FORGE_API_URL` e `BUILT_IN_FORGE_API_KEY` continuam reservadas para recursos administrativos e integração de IA. Não commitar `.env` nem chaves de provedor no repositório.

Para testar somente o login padrão sem cadastro ou confirmação por email, use `VITE_AUTH_LOGIN_ONLY=true` no `.env`. Remova a variável ou use `false` para restaurar o fluxo completo de cadastro e notificações por email.

As futuras integrações devem acrescentar somente variáveis server-side para KYC, pagamentos e webhooks. A interface deve receber apenas estados e URLs temporárias necessárias.

## Testes

`server/auth.logout.test.ts` valida a remoção da sessão. `server/authorization.test.ts` valida que clientes não criam produtos, não administram o painel, que menores não iniciam candidatura de vendedor e que administradores autorizados acessam as estatísticas server-side.

## Próximas etapas de produção

A sequência recomendada é concluir o fluxo de documentos privados com provedor KYC, conectar um gateway de pagamentos com webhooks idempotentes, implementar pedidos e disputas, habilitar upload de mídias, concluir moderação e criar seeds administrativas de categorias. A integração oficial com Roblox deve ser feita somente após validar a capacidade permitida pela documentação vigente do provedor.
