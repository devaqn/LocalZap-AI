import { describe, it, expect, beforeEach } from 'vitest';
import { saveMessage, getRecentMessages, clearSession } from '../src/modules/memory/memory';
import { db } from '../src/lib/db';

describe('memory (SQLite in-memory)', () => {
  beforeEach(() => {
    db.exec('DELETE FROM messages');
  });

  it('returns messages in chronological order', () => {
    saveMessage('session-a', 'user', 'oi');
    saveMessage('session-a', 'assistant', 'olá!');
    saveMessage('session-a', 'user', 'tudo bem?');

    const history = getRecentMessages('session-a', 20);

    expect(history).toEqual([
      { role: 'user', content: 'oi' },
      { role: 'assistant', content: 'olá!' },
      { role: 'user', content: 'tudo bem?' },
    ]);
  });

  it('keeps sessions fully isolated from each other', () => {
    saveMessage('session-a', 'user', 'mensagem da sessão A');
    saveMessage('session-b', 'user', 'mensagem da sessão B');

    expect(getRecentMessages('session-a')).toEqual([{ role: 'user', content: 'mensagem da sessão A' }]);
    expect(getRecentMessages('session-b')).toEqual([{ role: 'user', content: 'mensagem da sessão B' }]);
  });

  it('respects the limit, keeping only the most recent messages', () => {
    for (let i = 1; i <= 5; i++) {
      saveMessage('session-a', 'user', `mensagem ${i}`);
    }

    const history = getRecentMessages('session-a', 2);

    expect(history).toEqual([{ role: 'user', content: 'mensagem 4' }, { role: 'user', content: 'mensagem 5' }]);
  });

  it('clearSession wipes only that session', () => {
    saveMessage('session-a', 'user', 'oi');
    saveMessage('session-b', 'user', 'oi');

    clearSession('session-a');

    expect(getRecentMessages('session-a')).toEqual([]);
    expect(getRecentMessages('session-b')).toHaveLength(1);
  });
});
