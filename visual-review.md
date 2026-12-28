# Revisão visual da primeira entrega

Data: 2026-09-21

A home, marketplace, Kobbi Feed, autenticação e painel de vendedor foram capturados em viewport desktop de 1280x720. A identidade visual ficou consistente com o briefing: fundo branco, roxo principal, cards arredondados, sombras suaves, mascote Kobbi em CSS e hierarquia tipográfica forte. O marketplace apresenta estado vazio honesto quando o banco ainda não possui anúncios, sem dados fictícios. O feed apresenta composer, navegação lateral, estados vazios e avisos de funcionalidades pendentes. A autenticação deixa claro o uso de login seguro e a necessidade de validação no backend. O painel de vendedor exibe o status de cadastro, formulário de candidatura 18+ e aviso de privacidade dos documentos.

Não foram observados erros visuais críticos nos quatro fluxos capturados. As integrações de pagamento, KYC facial, chat e Roblox permanecem sinalizadas como pendentes de configuração oficial, sem simulação de APIs.

## Ajuste mobile final

A captura mobile de 375x812 foi repetida após reduzir o campo de busca para um botão de ícone no cabeçalho. O menu hamburger, logo, busca, notificações e avatar agora permanecem visíveis sem sobreposição; a home mantém o hero, CTAs e mascote legíveis. Marketplace e Feed também haviam sido validados no mesmo breakpoint, com filtros compactos e composer adaptado.

## Home de parceria VALLENTINO TV

A nova home foi capturada em desktop full-page e mobile 375x812. O hero agora é majoritariamente branco, com a marca Kobbibox em primeiro plano, lockup `KOBBIBOX × VALLENTINO TV`, destaque da parceria, CTAs e selo de parceiro sem declarar parceria oficial. O pato/mascote não aparece no hero. A imagem real do influenciador não estava presente nos anexos; por isso foi criado um slot visual profissional com monograma VT, pronto para ser substituído pelo asset autorizado.

As seções verificadas incluem Por que Kobbibox com quatro cards, bloco especial do parceiro, Explore o marketplace, comunidade com Feed/Reels/Comunidade e CTA roxo final. No mobile, o hero se torna vertical, os botões ocupam a largura disponível e a área visual do parceiro aparece abaixo do texto.

## Correção de identidade e configurações

A home foi verificada no navegador e exibe `KOBBIBOX × VALLENTINO TV` no lockup, destaque, selo e seção de parceria. O link `Conhecer perfil` aponta para uma rota interna do perfil de parceiro, sem redirecionamento genérico. A rota `/settings` foi aberta sem sessão e apresentou o estado de acesso com CTA `Entrar ou criar conta`; com sessão, ela oferece conta, preferências de notificações, privacidade e logout.

## Correção social — 2026-09-21

O Kobbi Feed foi revisado no navegador com posts reais, aba Para você/Seguindo, composer de foto/vídeo, reações emoji, comentários inline, compartilhamento e salvamento. As mídias usam contain no feed para evitar corte ou distorção. A rota `/notifications` deixou de ser placeholder e agora mostra acesso seguro para visitantes e central persistida para usuários autenticados. O menu mantém navegação própria da KOBBI e os posts exibem links de perfil.

## Revisão geral de perfil e compartilhamento — 2026-09-21

A revisão desktop confirmou que o perfil público agora organiza capa, avatar, nome, username, bio, estatísticas, ações e publicações em uma hierarquia única; o estado vazio deixou de aparecer para perfis com posts reais. O perfil mostra publicações do usuário e identifica reposts. Feed e Reels usam avatar e nome como links para o perfil.

A revisão mobile em 375x812 confirmou que o perfil não corta nome, bio, estatísticas ou ações; o Feed mantém composer e cards dentro da largura; e Reels apresenta CTA e estado vazio sem overflow. Mídias usam `object-fit: contain` no Feed/perfil para evitar cortes. O compartilhamento agora cria um repost persistido no perfil do usuário, com `sharedPostId` no banco e notificação para o autor original.

## Upload de Reels e notificações — 2026-09-21

O upload de Reels foi movido para endpoint binário autenticado (`/api/media/reels`), com suporte a MP4, WebM e MOV, limite de 30 MB, mensagens de erro visíveis e confirmação de publicação para toda a comunidade. O feed público continua consultando apenas posts publicados, incluindo vídeos, portanto Reels publicados entram na listagem pública e podem ser abertos por todos.

Curtidas e reações agora notificam o autor da publicação; comentários e compartilhamentos mantêm notificações direcionadas ao autor original. No Feed, o botão Curtir permanece com ação simples de curtir e abre a paleta de emojis após 450 ms de pressão contínua, com suporte a mouse, toque e prevenção do menu contextual.

A captura mobile de Reels e Feed em 375x812 não apresentou overflow ou cortes nos controles. Check, 11 testes e build de produção passaram; o endpoint rejeitou requisição anônima de teste com HTTP 401 de forma controlada.

## Molduras animadas Roblox — 2026-09-21

O catálogo foi revisado em desktop e mobile. As molduras agora apresentam previews de avatar e capa com gradientes em movimento, partículas, brilho e etiqueta de animação; os estilos diferenciam progressão, assinatura e reconhecimento oficial sem perder a linguagem visual KOBBI. O banner de teste deixa explícito que todas estão livres durante o período de avaliação.

O perfil público recebeu o token da moldura equipada na capa e no avatar. A capa usa gradiente animado, aura de partículas e borda pulsante; o avatar usa anel cromático animado. O mobile em 375x812 foi verificado sem corte de cards, botões ou textos.

## Correção de desbloqueio e coleção anime — 2026-09-21

A interface foi revisada para remover qualquer estado visual de bloqueio: todas as cartas exibem teste livre, e o botão permanece acionável mesmo quando a moldura já está equipada. O backend passou a marcar todas as molduras ativas como disponíveis e, ao equipar, cria automaticamente o vínculo `preview` em `userFrames`, sem exigir assinatura, nível ou desbloqueio anterior.

O catálogo ganhou quatro molduras animadas anime/Roblox: Sakura Shinobi, Cyber Otaku, Spirit Fox e Mecha Battle. A captura mobile confirmou que a coleção adicional mantém cards, textos e botões dentro do viewport.

## Auditoria de engenharia e correções — 2026-09-22

A auditoria revisou contratos tRPC, autenticação, persistência social, uploads, navegação e estados de interface. A rota de Mensagens deixou de ser placeholder e passou a listar conversas, carregar mensagens, marcar leitura e enviar mensagens persistidas apenas quando o follow é mútuo. O perfil público agora exibe o CTA de mensagem somente quando a relação mútua está confirmada.

Comentários passaram a suportar respostas persistidas por `parentCommentId`, curtidas persistidas e estado de curtida do usuário. A central de notificações agora possui filtros funcionais e ação para marcar todas como lidas. Publicações somente com mídia recebem legenda padrão válida; uploads vazios são rejeitados; e o endpoint de Reel retorna 401 antes de validar o corpo quando não há sessão. O CTA de contato do produto aponta para o perfil real do vendedor em vez de anunciar uma função inexistente.

As rotas Feed, Mensagens, Notificações e Molduras foram verificadas em desktop 1280x900 e mobile 375x812, sem cortes relevantes de texto, cards ou controles. `pnpm check`, 13 testes Vitest e `pnpm build` foram aprovados. A migration 0008 adiciona somente a relação opcional de resposta em comentários e foi aplicada com sucesso ao banco.

## Correção definitiva de identidade e mídia — 2026-09-23

A tela de configurações passou a enviar foto de perfil e capa por endpoint binário autenticado, removendo o limite de payload do tRPC que impedia arquivos maiores. Avatar aceita JPG, PNG e WebP até 5 MB. Capa aceita JPG, PNG, WebP, MP4, WebM e MOV até 30 MB. A migration 0009 adiciona `profiles.coverMediaType`, permitindo que o perfil público e o editor reproduzam vídeos de capa em autoplay, muted e loop.

O avatar da sidebar foi corrigido para formato circular fixo e preservação da imagem sem deformação. O breakpoint mobile foi reorganizado em duas colunas de navegação, com textos quebráveis e cartões sem overflow em 375px. A regra CSS que escondia a imagem de capa quando havia uma moldura equipada também foi removida.

Foram gerados quatro overlays PNG transparentes originais — Celestial, Shinobi, Cyber e Spirit — e publicados no storage do projeto. Eles aparecem no avatar equipado, no seletor de configurações e nos previews do catálogo anime/Roblox. As referências Pinterest fornecidas foram usadas apenas como direção estética, sem copiar artwork de terceiros.

Validação final: `pnpm check`, `pnpm test` com 13 testes e `pnpm build` aprovados. Os endpoints de avatar e capa retornam HTTP 401 para visitantes sem sessão. Screenshots desktop e mobile confirmaram molduras, configurações, textos e controles dentro da viewport.

## Ajuste de centralização das molduras — 2026-09-23

O preview do catálogo foi corrigido para usar um contêiner quadrado com centro geométrico fixo. O anel e o avatar agora compartilham `left: 50%`, `top: 50%` e transformação de centralização, enquanto o overlay PNG ocupa exatamente o contêiner do avatar. A animação vertical do anel foi removida do preview para não deslocar visualmente a moldura; partículas e brilho continuam ativos. A captura full-page do catálogo confirmou as molduras anime centralizadas nos quatro avatares.
