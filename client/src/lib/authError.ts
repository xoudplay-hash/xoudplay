const unavailableAuthMessage = "Não foi possível conectar ao servidor de autenticação. O serviço de login da versão publicada está indisponível; tente novamente quando a API estiver conectada.";

export function getAuthErrorMessage(message?: string) {
  if (!message) return undefined;
  if (/unexpected token|not valid json|<html|failed to fetch|networkerror|load failed/i.test(message)) {
    return unavailableAuthMessage;
  }
  return message;
}
