import fs from 'node:fs';
import { chatWithOllama, ChatMessage } from '../../integrations/ollama/ollama.client';
import { saveMessage, getRecentMessages, clearSession } from '../memory/memory';
import { env } from '../../config/env';

const MAX_HISTORY = 20;
const FALLBACK_PERSONALITY = 'Você é a LocalZap, uma assistente de IA local, educada e direta.';

export function loadPersonality(): string {
  try {
    return fs.readFileSync(env.PERSONALITY_FILE, 'utf-8').trim() || FALLBACK_PERSONALITY;
  } catch {
    return FALLBACK_PERSONALITY;
  }
}

export function buildMessages(sessionId: string, userMessage: string, extraContext?: string): ChatMessage[] {
  const personality = loadPersonality();
  const systemPrompt = extraContext ? `${personality}\n\nContexto adicional para esta conversa:\n${extraContext}` : personality;
  const history = getRecentMessages(sessionId, MAX_HISTORY);

  return [
    { role: 'system', content: systemPrompt },
    ...history.map((m): ChatMessage => ({ role: m.role, content: m.content })),
    { role: 'user', content: userMessage },
  ];
}

export async function chat(sessionId: string, userMessage: string, extraContext?: string): Promise<string> {
  const messages = buildMessages(sessionId, userMessage, extraContext);
  const reply = await chatWithOllama(messages);

  saveMessage(sessionId, 'user', userMessage);
  saveMessage(sessionId, 'assistant', reply);

  return reply;
}

export function resetSession(sessionId: string): void {
  clearSession(sessionId);
}
