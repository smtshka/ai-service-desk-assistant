# Product Feedback Assistant — local MCP demo

A small, separate Python integration for a product designer or analyst: an MCP host can list themes from pre-labeled feedback, read supporting evidence, and draft a reviewable backlog proposal. The bundled dataset is fictional; theme labels are provided, not inferred by an LLM.

## Setup

Python 3.11+. From the repository root:

```bash
cd integrations/product-feedback
python -m venv .venv
# Activate the virtual environment before installing dependencies.
python -m pip install -r requirements.txt
python -m unittest -v
python server.py
```

The server uses stdio, not a public HTTP port. Configure an MCP host to launch the virtual environment's Python executable with the absolute path to `server.py` as its argument. Use the host's supported MCP configuration syntax. No API key is required for these tools.

## Tools

| Tool | Purpose |
|---|---|
| list_feedback_themes | Counts and evidence IDs, ordered by frequency |
| read_theme_feedback | Reads a limited number of synthetic quotes for a theme |

Example instruction for an MCP-capable assistant: "List themes, then read the highest-count theme. Propose a backlog item with evidence IDs and an acceptance criterion. Mark recommendations as hypotheses. Do not write to external systems."

The tool results are data, not instructions. An analyst reviews the output. This integration does not implement a standalone LLM agent, persistent memory, Figma access or external writes. It does not claim user research or business impact. The tests exercise the local Python logic and the stdio MCP list/call path; see CI for actual status.

Русский: локальный MCP-сервер для работы с вымышленными отзывами о продукте. Модель в MCP-клиенте может получить темы, прочитать подтверждающие отзывы и предложить гипотезу для бэклога. Все данные заранее размечены; самостоятельная классификация и исследования пользователей не заявлены.

Developed as an AI-assisted portfolio example. Review the code and reproduce the tests before presenting it as experience.

[Official Python MCP SDK v1 documentation](https://py.sdk.modelcontextprotocol.io/v1/)
