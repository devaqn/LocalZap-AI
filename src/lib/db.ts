import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { env } from '../config/env';

// node:sqlite é nativo do Node (>=22.5), sem compilação nenhuma — evita a dor de
// cabeça de módulos nativos como better-sqlite3 em máquinas sem toolchain de C++.
if (env.DATABASE_PATH !== ':memory:') {
  const dir = path.dirname(env.DATABASE_PATH);
  if (dir && dir !== '.') {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export const db = new DatabaseSync(env.DATABASE_PATH);
db.exec('PRAGMA journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id, id);
`);
