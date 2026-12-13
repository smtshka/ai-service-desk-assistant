# Helio — AI Service Desk Assistant

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-3c873a)](https://nodejs.org/) [![Tests](https://github.com/smtshka/ai-service-desk-assistant/actions/workflows/ci.yml/badge.svg)](https://github.com/smtshka/ai-service-desk-assistant/actions/workflows/ci.yml) [![License](https://img.shields.io/badge/license-MIT-17201f)](LICENSE)

[Русский](README.md) · **English**

Helio is a local AI copilot MVP for a first-line IT service desk. It accepts a support request, redacts sensitive data, predicts the category and priority, assigns an SLA and responsible team, retrieves relevant knowledge-base guidance, and prepares a safe response draft.

The project demonstrates a complete product workflow rather than another standalone ML notebook: from an incoming ticket to human review and an auditable decision.

## Why this project

Service desks process many repetitive requests, while fully automated decisions may cause unsafe replies or incorrect routing. Helio uses a hybrid design:

- explainable local rules for category, priority, and SLA;
- retrieval over a local knowledge base;
- an optional LLM used only to improve the response draft;
- review flag for P1 and uncertain cases;
- pattern-based redaction of supported email, phone, password and token formats in both title and description before an external call.

## Features

| Area | Implementation |
|---|---|
| Triage | 6 request categories, responsible team, P1–P4 priority, and an explanation |
| SLA | 1–24 hour response target based on risk and impact |
| Security | Sensitive-data redaction and a fully local mode without API keys |
| Knowledge retrieval | Ranking by tags, text similarity, and ticket category |
| Human-in-the-loop | Mandatory review for critical and uncertain requests |
| Workflow | Analysis, ticket creation, queue, status updates, and action history |
| UI | Responsive dashboard with no build step or external npm dependencies |
| Quality | Unit and API tests covering the complete ticket lifecycle |

## Example

**Input:** “I received a phishing email and followed the link. Email: ivan@example.com, password: qwerty123.”

**Output:** security category, SOC route, P1 priority with a one-hour SLA, sensitive values redacted, mandatory human review, and relevant incident-response steps retrieved from the knowledge base.

## Architecture

```mermaid
flowchart LR
    UI[Web UI] --> API[Node.js REST API]
    API --> PII[PII redaction]
    PII --> TRIAGE[Triage and SLA]
    TRIAGE --> RAG[Knowledge retrieval]
    RAG --> DRAFT[Response draft]
    DRAFT -. optional .-> LLM[Responses API]
    DRAFT --> HITL[Human review]
```

## Quick start

Node.js 20.19+ is required. There are no external npm dependencies.

```bash
npm start
```

Open `http://127.0.0.1:3000` (loopback only by default) and run the test suite with `npm test`.

### Optional LLM mode

Copy `.env.example` to `.env`, set `OPENAI_API_KEY` and `OPENAI_MODEL`, then run `node --env-file=.env src/server.js`. The Responses API is used only to improve the redacted response draft. If the API is unavailable, the service automatically falls back to the local draft.

## API

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/health` | Service status and processing mode |
| `GET` | `/api/tickets` | Ticket queue |
| `POST` | `/api/analyze` | Analyze without saving |
| `POST` | `/api/tickets` | Analyze and create a ticket |
| `PATCH` | `/api/tickets/:id` | Human decision and audit trail |
| `GET` | `/api/knowledge` | Local knowledge base |

## Project structure

```text
public/              build-free web interface
src/engine.js        classification, SLA, retrieval, and redaction
src/llm.js           optional draft enhancement
src/server.js        HTTP server and REST API
src/store.js         demo storage and action audit trail
data/                local knowledge base
test/                unit and API tests
```

## Testing

Tests cover title and description redaction, routing, retrieval, validation, the API lifecycle and mocked LLM calls. See GitHub Actions for the current result. CI does not call the real provider.

## Limitations and next steps

- Demo rules and knowledge-base content do not replace an organization's operational policies.
- In-memory storage is cleared after each restart.
- Redaction is pattern-based; confidence and relevance are heuristic scores, not calibrated probabilities. Use synthetic data only.
- No authentication or role-based access control is implemented. Do not expose this prototype publicly without additional safeguards. Human review is represented by status, not verified identity.
- Next steps: a labeled production dataset, RBAC, persistent storage, quality monitoring, and SLA-matrix validation.

## Product workflow and evaluation

[Process, user journey and evaluation plan](docs/product-case.md).

## Author

Stepan Toporkov — Information Security student interested in AI/ML, process automation, and cybersecurity.

## License

MIT

## Reproducible evaluation and automation

- `npm run evaluate` reports exact-match category and priority accuracy on disclosed synthetic smoke cases; see [methodology and limitations](docs/evaluation.md).
- [Local n8n workflow example](integrations/n8n/README.md): importable HTTP integration, not yet verified end-to-end in n8n.
- The UI saves the reviewed draft using a one-time preview ID (up to 10 minutes) rather than calling the LLM again. Use only synthetic data: temporary previews reside in memory.
- [Product Feedback Assistant (Python + MCP)](integrations/product-feedback/README.md) — a separate local example for designers and analysts, exposing read-only synthetic feedback tools. Not an MCP integration of Helio's core.
