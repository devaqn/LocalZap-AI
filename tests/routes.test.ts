import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { FastifyInstance } from 'fastify';

const { chatWithOllamaMock } = vi.hoisted(() => ({ chatWithOllamaMock: vi.fn() }));

vi.mock('../src/integrations/ollama/ollama.client', () => ({
  chatWithOllama: chatWithOllamaMock,
}));

import { db } from '../src/lib/db';
import { buildApp } from '../src/app';

describe('routes', () => {
  let app: FastifyInstance;

  beforeEach(() => {
    db.exec('DELETE FROM messages');
    chatWithOllamaMock.mockReset();
  });

  afterEach(async () => {
    await app?.close();
  });

  it('GET /status reports the configured model', async () => {
    app = await buildApp();
    const response = await app.inject({ method: 'GET', url: '/status' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ ok: true, nome: 'LocalZap' });
  });

  it('POST /chat returns the assistant reply', async () => {
    chatWithOllamaMock.mockResolvedValue('resposta simulada');
    app = await buildApp();

    const response = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { mensagem: 'oi', sessao: 'teste' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ resposta: 'resposta simulada' });
  });

  it('POST /chat without mensagem returns 422', async () => {
    app = await buildApp();
    const response = await app.inject({ method: 'POST', url: '/chat', payload: {} });
    expect(response.statusCode).toBe(422);
  });

  it('surfaces the friendly Ollama-unreachable error over HTTP', async () => {
    const { AppError } = await import('../src/errors/AppError');
    chatWithOllamaMock.mockRejectedValue(new AppError('Não consegui falar com o Ollama...', 503));
    app = await buildApp();

    const response = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { mensagem: 'oi', sessao: 'teste' },
    });

    expect(response.statusCode).toBe(503);
  });
});
