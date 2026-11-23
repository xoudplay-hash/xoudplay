# XOUD PLAY — status de entrega

## Entregue e validado

### Núcleo de navegação e identidade visual

- [x] A aplicação expõe Início, XOUD Market, XOUD Feed, Anunciar, Chat, Meu XOUD e Painel admin.
- [x] A interface usa roxo profundo, violeta, branco e lilás claro, com cards arredondados, sombras suaves, tipografia moderna e responsividade em desktop e smartphone; as telas foram capturadas e revisadas.
- [x] A navegação usa sidebar no desktop e barra inferior adaptada no mobile.
- [x] O manifesto `client/public/manus-routes.json` declara todas as rotas de página.

### Autenticação e autorização

- [x] O login usa o fluxo real do starter Manus OAuth, com sessão `webdev_app_session`, nonce e validação no backend.
- [x] Market e Feed têm leitura pública; criação, edição, favoritos, comentários, conversas, perfil e administração passam por `protectedProcedure`/`adminProcedure`.
- [x] O resumo e a fila administrativa retornam `FORBIDDEN` sem sessão/role autorizada; a permissão não depende de esconder botão no frontend.

### XOUD Market e anúncios

- [x] A listagem permite pesquisa por título/descrição, filtro por categoria, condição, localização e faixa de preço e ordenação por preço/publicação.
- [x] O schema persiste título, descrição, categoria, marca, modelo, condição, preço, cidade/UF, entrega, garantia, nota fiscal, vendedor, data e status.
- [x] Usuários autenticados conseguem criar, editar, pausar, reativar e excluir seus próprios anúncios; o backend valida propriedade.
- [x] Favoritos persistem com unicidade por usuário/anúncio.
- [x] A página pública de detalhe só encontra anúncios com status `published`; anúncios pendentes, pausados, vendidos ou rejeitados não são expostos pela consulta pública.
- [x] O campo de capa aceita apenas URL pública opcional e deixa explícito que upload binário via Storage ainda não está habilitado.

### Feed comunitário

- [x] O Feed é separado do Market e possui categorias gamer próprias.
- [x] Usuários autenticados conseguem criar publicações textuais por categoria.
- [x] Curtidas, comentários e respostas persistem e têm proteção contra duplicidade nas curtidas.
- [x] A UI exibe autor, nível, data, categoria, conteúdo, curtidas e comentários.

### Chat e notificações

- [x] Usuários autenticados conseguem iniciar conversa a partir de um anúncio e enviar mensagens persistentes entre contas.
- [x] A lista mostra interlocutor, última mensagem e horário; mensagens recebidas são marcadas como lidas ao abrir a conversa.
- [x] O MVP usa polling verificável de 5–10 segundos; WebSocket/Redis para escala horizontal permanece documentado.
- [x] Notificações de mensagem, curtida, comentário e follow persistem; o procedimento protegido de marcar como lida está implementado.

### Meu XOUD e progressão

- [x] O perfil exibe nome, username, bio, data de entrada, nível, XP, anúncios, publicações, seguidores e seguindo.
- [x] O proprietário administra seus anúncios dentro da aba Anúncios, incluindo pausa, reativação e exclusão.
- [x] XP é concedido somente no backend por eventos de criação de anúncio e publicação, com progressão de nível calculada no servidor.
- [x] As abas futuras aparecem como estados responsáveis, sem inventar compras, vendas ou avaliações que ainda não existem.

### Painel administrativo

- [x] O painel admin exibe contagens reais de usuários, anúncios, posts e pendências.
- [x] A fila de anúncios pendentes permite aprovar ou recusar por mutações protegidas no servidor.

### Qualidade executada

- [x] `pnpm check` passou sem erros.
- [x] `pnpm test` passou: 2 arquivos e 6 testes.
- [x] `pnpm build` passou para frontend e bundle Node.
- [x] `/api/health` retornou `{"status":"ok"}`.
- [x] `/manus-routes.json` retornou JSON válido com as rotas declaradas.
- [x] Teste sem sessão confirmou `FORBIDDEN` no admin; detalhe inexistente/fora de publicação confirmou `NOT_FOUND`.

## Pendências explícitas antes de lançamento

- [ ] Upload binário real, validação de MIME/tamanho e indexação de imagens dependem da integração de Storage presignado.
- [ ] XOUD Protect não está ativo: não há checkout, custódia, split, estorno ou liberação de pedido. A página marca a proteção como indisponível nesta versão.
- [ ] WebSocket/Redis de produção ainda não foi habilitado; o Chat usa polling.
- [ ] Verificação de identidade, SMS/e-mail transacional, denúncias, bloqueios, disputas, avaliações vinculadas a transações e logs de auditoria ainda precisam de implementação e credenciais/políticas.
- [ ] XOUD PRIME e WEPLUSS ainda não ativam assinatura; não há confirmação de pagamento simulada.
- [ ] Termos, política de privacidade, regras comunitárias e fluxo de direitos LGPD precisam de revisão jurídica e implementação final.
- [ ] O warning do Vite sobre `/api/platform/config.js` sem `type="module"` permanece no build, embora não impeça a compilação; esse script é fornecido pelo runtime do starter.

## Atualização — XOUD ID, Membership e redesign responsivo

### Entregue e validado nesta fase

- [x] A rota `/login` possui uma tela exclusiva XOUD ID, com composição dividida no desktop, fluxo vertical no mobile, sessão segura, estado de usuário já conectado, CTA real para Manus OAuth e explicação clara de que a aplicação não armazena senha.
- [x] O projeto preserva Manus OAuth como autenticação oficial. Não foi criado um login paralelo de e-mail/senha, porque isso quebraria o contrato de Preview e criaria uma autenticação fictícia.
- [x] A rota `/membership` apresenta XOUD PRIME e WEPLUSS, alternância mensal/anual, benefícios, comparação, indicação de plano atual, preço configurável e estados de catálogo sem preço.
- [x] WEPLUSS é descrito como plano comercial para vendedores e não como selo de confiança ou verificação de reputação.
- [x] `membershipPlans`, `subscriptions` e `paymentEvents` estão persistidos no banco gerenciado, com migrações `0002_illegal_the_initiative.sql` e `0003_previous_yellow_claw.sql` geradas/aplicadas.
- [x] O painel admin permite configurar preço em BRL e ativar/desativar cada ciclo sem inserir preço definitivo automaticamente.
- [x] Stripe foi habilitado em sandbox pelo projeto e o webhook de teste foi conectado ao Preview atual.
- [x] O servidor cria Checkout Session somente com preço ativo e configurado, usa metadados do usuário/plano, abre o Checkout em nova aba e registra assinatura pendente.
- [x] `/api/stripe/webhook` recebe corpo bruto, valida `stripe-signature`, deduplica `event.id` e processa `checkout.session.completed` e eventos `customer.subscription.*` antes de ativar/atualizar a assinatura.
- [x] Meu XOUD possui a seção Minha assinatura com plano, status, contratação, próxima cobrança, histórico persistido e cancelamento ao fim do período via Stripe quando há assinatura confirmada.
- [x] A experiência visual foi ampliada com hero Membership, cards premium, comparação, estados de foco, feedback, configurações admin e breakpoints específicos para desktop, tablet e smartphone.
- [x] `/manus-routes.json` inclui `/login` e `/membership`; o health check continua respondendo `{"status":"ok"}` e `membership.plans` retorna o catálogo persistido.

### Pendências reais desta fase

- [ ] O fluxo de código de verificação por e-mail, recuperação por senha e criação de conta por formulário não foi implementado localmente porque o projeto usa Manus OAuth real; esses fluxos devem ser tratados pelo provedor Manus ou por um provedor explicitamente escolhido, sem duplicar credenciais.
- [ ] O Checkout ainda exige que o administrador configure preços e que o Stripe sandbox esteja operacional; sem preço, o botão permanece bloqueado e nenhuma assinatura é criada.
- [ ] Não foram armazenados números de cartão, CVC, validade, chaves ou payloads brutos; o histórico atual representa eventos/assinaturas do provedor, e recibos/faturas detalhados podem ser acrescentados depois se forem necessários.
- [ ] A troca de plano ainda leva o usuário ao catálogo e não altera uma assinatura ativa automaticamente; essa operação requer política de proration e confirmação do provedor.
- [ ] Para produção, o owner ainda precisa reivindicar/configurar o sandbox, fornecer chaves live pelo Dashboard, conectar o webhook de produção e publicar uma versão após essa configuração.
- [ ] A integração Stripe implementada cobre Membership; compra protegida do XOUD Market, custódia, split, disputa e liberação de pedidos continuam pendentes.
