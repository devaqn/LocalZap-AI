import { buildApp } from './app';
import { env } from './config/env';
import { logger } from './lib/logger';
import { startBot } from './bot';

async function main() {
  const app = await buildApp();
  await app.listen({ port: env.PORT, host: '0.0.0.0' });
  logger.info(`LocalZap AI rodando em ${env.APP_BASE_URL} — chat em ${env.APP_BASE_URL}/chat.html`);

  startBot().catch((error) => logger.error({ err: error }, 'Falha ao iniciar o bot do WhatsApp'));
}

main().catch((error) => {
  logger.error({ err: error }, 'Falha ao iniciar o servidor');
  process.exit(1);
});
