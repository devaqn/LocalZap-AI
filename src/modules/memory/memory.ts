import { db } from '../../lib/db';

export interface StoredMessage {
  role: 'user' | 'assistant';
  content: string;
}

const insertStmt = db.prepare('INSERT INTO messages (session_id, role, content) VALUES (?, ?, ?)');
const recentStmt = db.prepare('SELECT role, content FROM messages WHERE session_id = ? ORDER BY id DESC LIMIT ?');
const clearStmt = db.prepare('DELETE FROM messages WHERE session_id = ?');

export function saveMessage(sessionId: string, role: 'user' | 'assistant', content: string): void {
  insertStmt.run(sessionId, role, content);
}

// Busca as mais recentes em ordem decrescente (mais barato com o índice) e inverte
// na volta, pra devolver em ordem cronológica — a ordem que o modelo espera.
export function getRecentMessages(sessionId: string, limit = 20): StoredMessage[] {
  const rows = recentStmt.all(sessionId, limit) as unknown as StoredMessage[];
  return rows.reverse();
}

export function clearSession(sessionId: string): void {
  clearStmt.run(sessionId);
}
