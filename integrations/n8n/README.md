# n8n local automation example / Пример автоматизации

A minimal importable workflow: Manual Trigger → HTTP Request → review the response in n8n. It calls the existing local analysis API with a synthetic ticket, without creating a ticket or sending a message. The workflow is inactive by default.

1. Run Helio with `npm start` (Node.js 20.19+).
2. Run n8n locally on the same host, outside a separate container.
3. Import [helio-triage.json](helio-triage.json) from file in the n8n editor.
4. Execute manually and inspect the category, priority, knowledge and draft in the output.
5. For a different deployment topology, configure networking explicitly; do not expose this unauthenticated demo to the public Internet.

No credentials or real user data are included. The JSON is a reference integration; end-to-end execution in n8n has not yet been verified. This is not an autonomous agent.

Русский: пример ручного запуска автоматизации в n8n через HTTP API Helio. Используйте синтетические данные и проверяйте результат вручную. Импорт и запуск в n8n ещё требуют проверки.

[HTTP Request documentation](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.httprequest/) · [Import/export](https://docs.n8n.io/workflows/export-import/)
