import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { parseOrThrow } from '../../middlewares/validate';
import { chat, resetSession } from './chat.service';
import { env } from '../../config/env';

const chatSchema = z.object({
  mensagem: z.string().min(1),
  sessao: z.string().min(1).default('padrao'),
  contexto: z.string().optional(),
});

const resetSchema = z.object({
  sessao: z.string().min(1).default('padrao'),
});

export async function chatRoutes(app: FastifyInstance) {
  app.post('/chat', async (request, reply) => {
    const { mensagem, sessao, contexto } = parseOrThrow(chatSchema, request.body);
    const resposta = await chat(sessao, mensagem, contexto);
    return reply.send({ resposta });
  });

  app.post('/chat/reset', async (request, reply) => {
    const { sessao } = parseOrThrow(resetSchema, request.body);
    resetSession(sessao);
    return reply.status(204).send();
  });

  app.get('/status', async (_request, reply) => {
    return reply.send({ ok: true, nome: 'LocalZap', backend: 'ollama', modelo: env.OLLAMA_MODEL });
  });
}
