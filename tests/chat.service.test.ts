import { describe, it, expect, vi, beforeEach } from 'vitest';

const { chatWithOllamaMock } = vi.hoisted(() => ({ chatWithOllamaMock: vi.fn() }));

vi.mock('../src/integrations/ollama/ollama.client', () => ({
  chatWithOllama: chatWithOllamaMock,
}));

import { db } from '../src/lib/db';
import { saveMessage, getRecentMessages } from '../src/modules/memory/memory';
import { buildMessages, chat } from '../src/modules/chat/chat.service';

describe('buildMessages', () => {
  beforeEach(() => {
    db.exec('DELETE FROM messages');
  });

  it('puts the personality as the system message, then history, then the new message', () => {
    saveMessage('session-a', 'user', 'oi');
    saveMessage('session-a', 'assistant', 'olá!');

    const messages = buildMessages('session-a', 'tudo bem?');

    expect(messages[0].role).toBe('system');
    expect(messages.slice(1)).toEqual([
      { role: 'user', content: 'oi' },
      { role: 'assistant', content: 'olá!' },
      { role: 'user', content: 'tudo bem?' },
    ]);
  });

  it('appends extra context to the system prompt when provided', () => {
    const messages = buildMessages('session-a', 'oi', 'Regras extras da empresa X.');
    expect(messages[0].content).toContain('Regras extras da empresa X.');
  });
});

describe('chat', () => {
  beforeEach(() => {
    db.exec('DELETE FROM messages');
    chatWithOllamaMock.mockReset();
  });

  it('persists both the user message and the assistant reply', async () => {
    chatWithOllamaMock.mockResolvedValue('resposta da IA');

    const reply = await chat('session-a', 'pergunta do usuário');

    expect(reply).toBe('resposta da IA');
    expect(getRecentMessages('session-a')).toEqual([
      { role: 'user', content: 'pergunta do usuário' },
      { role: 'assistant', content: 'resposta da IA' },
    ]);
  });

  it('does not leak conversation history between different sessions', async () => {
    chatWithOllamaMock.mockResolvedValue('ok');

    await chat('session-a', 'mensagem A');
    await chat('session-b', 'mensagem B');

    const messagesForB = buildMessages('session-b', 'nova pergunta');
    const userContents = messagesForB.filter((m) => m.role === 'user').map((m) => m.content);

    expect(userContents).not.toContain('mensagem A');
  });
});
