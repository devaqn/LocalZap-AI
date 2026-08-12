import { env } from '../../config/env';
import { AppError } from '../../errors/AppError';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface OllamaChatResponse {
  message: { role: string; content: string };
}

export async function chatWithOllama(messages: ChatMessage[]): Promise<string> {
  let response: Response;

  try {
    response = await fetch(`${env.OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: env.OLLAMA_MODEL, messages, stream: false }),
    });
  } catch {
    throw new AppError(
      `Não consegui falar com o Ollama em ${env.OLLAMA_BASE_URL}. Ele está instalado e rodando? ` +
        'Veja https://ollama.com/download',
      503
    );
  }

  if (response.status === 404) {
    throw new AppError(
      `O Ollama respondeu 404 — o modelo "${env.OLLAMA_MODEL}" provavelmente não foi baixado ainda. ` +
        `Rode: ollama pull ${env.OLLAMA_MODEL}`,
      503
    );
  }

  if (!response.ok) {
    throw new AppError(`O Ollama respondeu ${response.status}`, 502);
  }

  const data = (await response.json()) as OllamaChatResponse;
  return data.message.content;
}
