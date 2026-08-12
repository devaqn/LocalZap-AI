# 💜 LocalZap AI

**Sua própria IA, rodando no seu computador, respondendo pelo seu WhatsApp — sem mensalidade, sem chave de API, sem seus dados saindo da máquina.**

Todo assistente de IA "de verdade" hoje depende de mandar suas mensagens pra nuvem de
alguém (OpenAI, Anthropic, Google...) e pagar por token. O LocalZap AI é o oposto: ele
roda inteiramente na sua máquina usando [Ollama](https://ollama.com), e você conversa
com ele pelo WhatsApp ou por uma página de chat no navegador. Zero cobrança por
mensagem, zero dado saindo pra fora, funciona até sem internet.

## Índice

- [Por que local](#-por-que-local)
- [Como funciona](#-como-funciona)
- [Stack técnica](#-stack-técnica)
- [Estrutura do projeto](#-estrutura-do-projeto)
- [Como rodar localmente](#-como-rodar-localmente)
- [API — endpoints](#-api--endpoints)
- [Personalidade](#-personalidade)
- [Segurança e privacidade](#-segurança-e-privacidade)
- [Testes e CI](#-testes-e-ci)
- [Decisões de arquitetura (trade-offs)](#-decisões-de-arquitetura-trade-offs)
- [Roadmap](#-roadmap)

## 🤔 Por que local

- **Zero custo por mensagem** — sem chave de API paga, sem contador de tokens, sem surpresa na fatura
- **Privacidade real** — a conversa nunca sai da sua rede; nem o modelo "liga" pra internet
- **Funciona offline** — uma vez com o modelo baixado, não depende de nada externo
- **Você é dono da personalidade** — edita um `.txt`, reinicia, e ela já é outra

## ✨ Como funciona

1. Você instala o [Ollama](https://ollama.com/download) e baixa um modelo pequeno
   (`ollama pull qwen2.5:3b` — ~2GB, roda bem até em notebook sem GPU dedicada).
2. Sobe o LocalZap AI (`npm run dev`) — ele expõe uma API HTTP, uma página de chat no
   navegador, e (se você quiser) um bot de WhatsApp.
3. Cada conversa tem **memória própria**, guardada em SQLite — o WhatsApp de cada
   contato é uma sessão isolada; a página web gera uma sessão aleatória por aba.
4. A personalidade (`personalidade.txt`) vira o system prompt em toda conversa —
   edite o arquivo e a próxima resposta já sai diferente, sem precisar reiniciar o código.

## 📦 Stack técnica

| Camada | Tecnologias |
|---|---|
| Servidor | Node.js 22+ · TypeScript · Fastify 5 · Zod |
| IA | [Ollama](https://ollama.com) (local) via API HTTP própria — nenhum SDK de nuvem |
| Memória | `node:sqlite` — nativo do Node, **zero compilação** (ao contrário de `better-sqlite3`, que exige toolchain de C++) |
| WhatsApp | `@whiskeysockets/baileys` (adapter `stub`\|`baileys`) |
| Chat web | HTML + JS puro, zero build step |
| Testes | Vitest |
| CI | GitHub Actions (lint + typecheck + test + build) |

## 📁 Estrutura do projeto

```
LocalZapAI/
├── src/
│   ├── integrations/
│   │   ├── ollama/ollama.client.ts     # chama a API local do Ollama
│   │   └── whatsapp/                    # adapter stub | baileys
│   ├── modules/
│   │   ├── memory/memory.ts              # histórico por sessão (SQLite)
│   │   └── chat/chat.service.ts + chat.routes.ts
│   ├── bot.ts                              # roteia mensagem do WhatsApp → chat
│   ├── app.ts / server.ts
│   └── config/env.ts
├── public/chat.html                        # chat web
├── personalidade.txt                        # editável, vira o system prompt
└── tests/
```

## ⚡ Como rodar localmente

### Pré-requisitos
- Node.js ≥ 22.5 (usa `node:sqlite`, nativo do Node)
- [Ollama](https://ollama.com/download) instalado

```bash
# 1. Baixe um modelo (uma vez só)
ollama pull qwen2.5:3b

# 2. Instale e configure
npm install
cp .env.example .env

# 3. Suba o servidor
npm run dev
```

- Chat no navegador: **http://localhost:4300/chat.html**
- Para testar sem WhatsApp real, deixe `WHATSAPP_ENABLED=false` no `.env` — o adapter
  `stub` só loga as mensagens no console. Com `true`, escaneie o QR Code que aparece
  no terminal.
- Sem o Ollama rodando, `/chat` responde com um erro claro explicando o que fazer —
  não trava nem estoura um stack trace confuso.

## 🔌 API — endpoints

| Método | Rota | Descrição |
|---|---|---|
| POST | `/chat` | `{ mensagem, sessao?, contexto? }` → `{ resposta }` |
| POST | `/chat/reset` | `{ sessao }` — apaga a memória daquela sessão |
| GET | `/status` | `{ ok, nome, backend, modelo }` |
| GET | `/health` | Health check |

O campo `contexto` deixa você especializar a mesma IA para sistemas diferentes sem
mudar a personalidade base — ex: um bot de agendamento manda as regras do negócio ali,
um bot de suporte manda o catálogo de produtos.

## 🎭 Personalidade

Edite `personalidade.txt` — o texto inteiro vira o system prompt em toda conversa.
Já vem com regras básicas (não inventar fatos, avisar quando não sabe algo). Salvou o
arquivo? Só a próxima mensagem já usa a versão nova — não precisa reiniciar o servidor.

## 🔐 Segurança e privacidade

- Nenhuma mensagem sai da sua máquina — o Ollama roda 100% local, sem chamada de rede
  externa para gerar as respostas
- Memória em SQLite local (`data/localzap.db`), nunca sincronizada com nada
- Rate limiting básico (60 req/min por IP) na API HTTP
- Sem autenticação na API HTTP por padrão — pensada pra rodar na sua própria máquina/rede;
  se for expor pra internet, coloque atrás de uma VPN ou adicione uma chave (ver roadmap)

## 🧪 Testes e CI

```bash
npm test
```

Cobertura atual (`tests/`):
- `memory.test.ts` — ordem cronológica, isolamento entre sessões, respeito ao limite
  de histórico, limpeza de sessão — tudo contra um SQLite **em memória de verdade**
  (não mockado), já que `node:sqlite` torna isso trivial
- `chat.service.test.ts` — montagem da mensagem (personalidade + histórico + nova
  pergunta), persistência da pergunta e resposta, isolamento de sessão end-to-end
- `ollama.client.test.ts` — resposta de sucesso, Ollama fora do ar, modelo não
  baixado (404), erro genérico — com `fetch` mockado
- `routes.test.ts` — `/status` e `/chat` via `app.inject()`, incluindo o erro
  amigável de Ollama inacessível propagado até a resposta HTTP
- `env.test.ts` — regressão específica do `WHATSAPP_ENABLED` (ver trade-offs)

CI (`.github/workflows/ci.yml`) roda lint + typecheck + test + build — sem serviço de
banco, já que o SQLite é embutido no processo.

## 🧭 Decisões de arquitetura (trade-offs)

- **`node:sqlite`, não `better-sqlite3`**: a primeira tentativa usou `better-sqlite3`
  (o padrão de mercado), mas ele exige compilar um módulo nativo — e sem o toolchain de
  C++/Visual Studio instalado, a instalação falha na hora. `node:sqlite` é nativo do
  próprio Node (≥22.5), zero compilação, mesma API de `.prepare().run()/.all()` — troca
  direta, sem downside real pro escopo deste projeto.
- **Sem fallback multi-provedor (Groq, cloud)**: o próprio Ollama tem um projeto irmão
  do autor (Annylink) que suporta Ollama *ou* Groq como motor. Aqui o foco é
  deliberadamente só local — misturar um fallback em nuvem diluiria a proposta central
  ("zero dado sai da sua máquina").
- **`WHATSAPP_ENABLED=false` via `z.coerce.boolean()` não funcionava** — mesma
  correção feita nos outros projetos da série: `Boolean("false")` é `true` em
  JavaScript, então o coerce do Zod ignorava silenciosamente o `false` do `.env`.
  Corrigido com comparação de string explícita, coberto por teste de regressão.

## 🗺️ Roadmap

- Suporte a Groq como motor alternativo (mesmo modelo de fallback do Annylink)
- Chave de API opcional pra quem quiser expor a API HTTP fora da própria rede
- Comandos especiais no WhatsApp (`/limpar` para resetar a sessão, `/personalidade` para trocar de perfil na hora)
- Exportar o histórico de uma sessão como texto

## 📄 Licença

Projeto pessoal — todos os direitos reservados.
