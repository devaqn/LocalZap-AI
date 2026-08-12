import { describe, it, expect, vi, afterEach } from 'vitest';
import { chatWithOllama } from '../src/integrations/ollama/ollama.client';

describe('chatWithOllama', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the assistant reply on success', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ message: { role: 'assistant', content: 'oi, tudo bem?' } }),
      })
    );

    const reply = await chatWithOllama([{ role: 'user', content: 'oi' }]);
    expect(reply).toBe('oi, tudo bem?');
  });

  it('gives a clear, actionable error when Ollama is not reachable', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('ECONNREFUSED'))
    );

    await expect(chatWithOllama([{ role: 'user', content: 'oi' }])).rejects.toMatchObject({
      statusCode: 503,
    });
  });

  it('gives a clear error when the model was not pulled yet (404)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));

    await expect(chatWithOllama([{ role: 'user', content: 'oi' }])).rejects.toMatchObject({
      statusCode: 503,
    });
  });

  it('throws a 502 for any other non-ok response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));

    await expect(chatWithOllama([{ role: 'user', content: 'oi' }])).rejects.toMatchObject({
      statusCode: 502,
    });
  });
});
