# XOUD PLAY — acompanhamento técnico

## Entregue neste milestone

- [x] Scaffold full-stack WebDev com React, Express, tRPC, autenticação, banco e storage.
- [x] Marketplace, seller, feed, favoritos, pedidos, auditoria e RBAC server-side.
- [x] Home XOUD PLAY com parceria XOUD PLAY × VALLENTINO TV, identidade roxa e responsividade.
- [x] Perfil público com username, nome de exibição, bio, capa, seguidores e selos.
- [x] Cooldown de 30 dias para mudança de nome, validado no backend.
- [x] Molduras combináveis por nível de vendedor, assinatura e concessão oficial.
- [x] Selos de vendedor verificado e Influenciador Oficial, sem concessão automática por XP ou compra.
- [x] Painel do usuário com identidade, assinatura, coins, progressão e atalhos funcionais.
- [x] Carteira Kobbi Coins com saldo, valor elegível, histórico e resgate idempotente.
- [x] Regras testáveis de conversão de coins, comissão progressiva e níveis 1–100.
- [x] Console administrativo com concessão/revogação auditada de Influenciador Oficial.
- [x] Migração Drizzle `0002_rainy_the_enforcers.sql` gerada, revisada e aplicada ao banco.
- [x] Estados sem sessão verificados no navegador em `/dashboard`, `/profile/frames`, `/wallet/kobbi-coins` e perfil público inexistente.

## Validação

- `pnpm check`: aprovado.
- `pnpm test`: aprovado — 3 arquivos, 11 testes.
- `pnpm build`: aprovado.

## Melhorias aplicadas nesta revisão

- [x] Estados de erro com ação de nova tentativa no Marketplace, Feed e Reels.
- [x] Estado vazio do Marketplace diferencia catálogo sem anúncios de filtros sem correspondência.
- [x] Filtros locais de vendedor verificado e ordenação por preço aplicados aos resultados exibidos.
- [x] Textos do cabeçalho e Marketplace deixam claro que pagamentos protegidos dependem da integração do gateway e que a verificação está em configuração.
- [x] Hashtags e âncora visual da home atualizadas para XOUD PLAY.

## Pendências de integração externa

- Gateway de pagamento/assinatura ainda precisa de credenciais e webhook oficial.
- KYC/documentos de vendedor dependem do provedor aprovado; documentos continuam privados.
- Entrega digital, disputa e antifraude precisam ser conectados ao provedor operacional.
- Upload de avatar/capa e mídia devem usar storage privado quando o fluxo for ativado.
- A carteira concede coins automaticamente quando o fluxo de pedido concluído chamar `awardKobbiCoinsForCompletedOrder`.
- O catálogo de recompensas inicia vazio até a administração cadastrar estoque real.
- O slot visual do parceiro continua aguardando asset autorizado do VALLENTINO TV.

## Bugs conhecidos

- Nenhum erro TypeScript, build ou teste conhecido neste milestone.
- O bundle frontend ultrapassa 500 kB após minificação; code splitting por rota é recomendável antes de produção.
- O warning do pnpm sobre o campo `pnpm` no `package.json` é ambiental e não impede check, testes ou build.
