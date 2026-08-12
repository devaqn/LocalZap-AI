import { whatsapp, IncomingMessage } from './integrations/whatsapp';
import { chat } from './modules/chat/chat.service';
import { AppError } from './errors/AppError';
import { logger } from './lib/logger';

async function routeIncomingMessage(message: IncomingMessage) {
  try {
    // O próprio telefone é a sessão — cada contato tem sua própria memória.
    const resposta = await chat(message.phoneE164, message.text);
    await whatsapp.sendMessage(message.phoneE164, resposta);
  } catch (error) {
    const text =
      error instanceof AppError ? error.message : 'Deu ruim aqui do meu lado processando isso 😅';
    logger.error({ err: error, phoneE164: message.phoneE164 }, 'Falha ao responder mensagem do WhatsApp');
    await whatsapp.sendMessage(message.phoneE164, `❌ ${text}`);
  }
}

export function startBot() {
  whatsapp.onMessage(routeIncomingMessage);
  return whatsapp.start();
}
