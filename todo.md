# XOUD PLAY — acompanhamento técnico

## Recursos recentes

- [x] A tela de mensagens consulta conversas e mensagens em intervalos curtos para refletir novas mensagens sem recarregar a página.
- [x] A lista mostra contagem de mensagens não lidas e a conversa marca mensagens recebidas como lidas ao abrir.
- [x] Contato com vendedor autorizado permanece disponível, além do fluxo de follow mútuo.
- [x] Conversas incluem ações para bloquear/desbloquear e denunciar contas; denúncias são registradas para revisão.
- [x] Preferências de notificações da conta e da comunidade são persistidas no banco por usuário.
- [x] Email de confirmação e recuperação usa a paleta vinho, carmesim, escarlate e branco da XOUD PLAY.
- [x] README atualizado para refletir a marca e o estado atual dos recursos.

## Pendências operacionais

- Executar a migração `0012_account_notifications_and_user_blocks.sql` em cada banco de produção antes de usar as novas rotas.
- A entrega de notificações push não está implementada; as preferências controlam avisos dentro da plataforma e a geração de avisos de mensagem.
- Chat usa atualização periódica; WebSocket/push em tempo real pode ser adicionado quando houver necessidade de escala.
- A equipe ainda precisa revisar a fila de denúncias por meio das ferramentas administrativas.
- Gateway de pagamento e KYC continuam dependendo das integrações externas já descritas no README.
