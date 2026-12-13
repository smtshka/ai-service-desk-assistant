# Helio — AI Service Desk Assistant

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-3c873a)](https://nodejs.org/) [![Tests](https://github.com/smtshka/ai-service-desk-assistant/actions/workflows/ci.yml/badge.svg)](https://github.com/smtshka/ai-service-desk-assistant/actions/workflows/ci.yml) [![License](https://img.shields.io/badge/license-MIT-17201f)](LICENSE)

[Русский](README.md) · **English**

Helio is a local service desk copilot. It reads a ticket, suggests a category, priority and team, looks up guidance in a knowledge base, and drafts a reply. The goal is to reduce repetitive work while keeping decisions with a support specialist.

## Features

- Rule-based triage and P1–P4 priorities.
- Knowledge retrieval by tags, text and category.
- Pattern-based redaction of email, phone, password and token formats.
- Local reply drafting, with optional OpenAI Responses API enhancement.
- Review flags for critical or uncertain tickets.
- Ticket queue, status history and saving the reviewed draft.

## Getting started

Requires Node.js 20.19+. No external npm packages.

```bash
npm start
```

Open http://127.0.0.1:3000 and try a sample ticket. For example, a suspicious email should be routed to security with priority P1 and relevant guidance.

For optional LLM mode, copy `.env.example` to `.env`, set `OPENAI_API_KEY` and `OPENAI_MODEL`, and run:

```bash
node --env-file=.env src/server.js
```

The service falls back to a local draft if the API is unavailable.

## Architecture

```mermaid
flowchart LR
    UI[Web UI] --> API[REST API]
    API --> Rules[Triage and SLA]
    API --> Mask[Redaction]
    Rules --> KB[Knowledge base]
    Mask --> Draft[Local draft]
    KB --> Draft
    Draft -. optional .-> LLM[Responses API]
    Draft --> Review[Human review]
    LLM --> Review
    Review --> Queue[Ticket queue]
```

| File | Purpose |
|---|---|
| `src/engine.js` | Rules, SLA, retrieval and redaction |
| `src/llm.js` | Responses API |
| `src/server.js` | HTTP API and previews |
| `src/store.js` | Ticket queue and history |
| `public/` | Web UI |
| `test/` | Automated tests |

## API

| Method | Route |
|---|---|
| GET | `/api/health` |
| GET | `/api/knowledge` |
| GET | `/api/tickets` |
| POST | `/api/analyze` |
| POST | `/api/tickets` |
| PATCH | `/api/tickets/:id` |

Analysis returns a single-use preview ID valid for up to 10 minutes, so the UI can save the reviewed draft without a second LLM call.

## Tests and examples

```bash
npm test
npm run evaluate
```

The tests cover ticket processing, redaction, API calls and mocked LLM responses. The evaluation uses 12 synthetic cases; CI does not call the real LLM provider.

- [Evaluation notes](docs/evaluation.md)
- [Product workflow and measurement plan](docs/product-case.md)
- [n8n HTTP workflow example](integrations/n8n/README.md) (not yet run in n8n)
- [Product Feedback Assistant](integrations/product-feedback/README.md) — a separate Python MCP example.

## Limitations

This is a local educational prototype. Tickets and previews live in memory and disappear after a restart. Redaction uses patterns, and confidence scores are heuristic. Use synthetic data only. There is no authentication or role-based access control; public deployment requires additional safeguards. Human review is represented by status, not verified identity.

AI tools assisted development, including code and documentation. No impact on real-world workflows has been measured.

Stepan Toporkov · [MIT](LICENSE)
