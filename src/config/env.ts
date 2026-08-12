import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().default(4300),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  // Nome não pode ser BASE_URL — Vite/Vitest reserva esse nome e injeta seu próprio
  // valor ("/") em process.env, o que quebraria a validação de URL aqui.
  APP_BASE_URL: z.string().url().default('http://localhost:4300'),

  OLLAMA_BASE_URL: z.string().url().default('http://localhost:11434'),
  OLLAMA_MODEL: z.string().default('qwen2.5:3b'),

  DATABASE_PATH: z.string().default('./data/localzap.db'),
  PERSONALITY_FILE: z.string().default('./personalidade.txt'),

  // NÃO usar z.coerce.boolean() aqui: ele faz Boolean(str) por baixo dos panos, e
  // Boolean("false") é `true` em JS (qualquer string não-vazia é truthy) — isso faz
  // WHATSAPP_ENABLED=false no .env ser silenciosamente ignorado.
  WHATSAPP_ENABLED: z
    .string()
    .default('true')
    .transform((value) => value.toLowerCase() !== 'false'),
  WHATSAPP_SESSION_DIR: z.string().default('./whatsapp-sessions'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Variáveis de ambiente inválidas:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
