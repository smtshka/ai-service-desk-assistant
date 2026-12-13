# Product case / Продуктовый кейс

## Problem / Проблема

A support specialist repeatedly reads requests, identifies the responsible team, looks up guidance and drafts an answer. These steps are candidates for automation, but routing and the final reply require accountability.

Специалист повторяет триаж, поиск инструкции и подготовку черновика. Цель прототипа — сократить ручные действия без передачи полномочий модели.

## Workflow / Сценарий

1. Enter a synthetic support ticket.
2. Run deterministic triage and retrieve local guidance.
3. Review the proposed priority, knowledge sources and response draft.
4. Save the ticket. Mark critical/uncertain cases as reviewed only after checking them.

LLM enhancement is optional. The model cannot execute operations or update records. The system is not an autonomous agent and does not implement MCP.

## Acceptance and measurement / Критерии и метрики

| Metric | Proposed evaluation |
|---|---|
| Time to first draft | Median task time with and without the prototype on identical synthetic cases |
| Routing quality | Agreement with independently labeled categories and priorities |
| Draft quality | Human rubric: relevance, factuality, actionable next steps, no unsupported promises |
| Safety | Known-format redaction tests; critical-case review rate |
| Usability | Observe task completion and collect feedback from test participants |

No user study or measured time saving is claimed. These are evaluation proposals, not achieved results.

## Next iteration / Следующий этап

A similar workflow could support product designers and analysts: collect feedback, group recurring themes, retrieve research notes and prepare a reviewable summary. Helio's core does not implement that workflow. A separate [local MCP feedback example](../integrations/product-feedback/README.md) demonstrates read-only tools for a synthetic, pre-labeled dataset; no real user study or autonomous agent is claimed.

A [local n8n example](../integrations/n8n/README.md) is available separately (execution in n8n not verified). A design-tool API, authenticated deployment and persistent storage remain future work.
