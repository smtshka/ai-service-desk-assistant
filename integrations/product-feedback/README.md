# Product Feedback Assistant

Локальный MCP-сервер на Python для работы с отзывами о продукте. В комплекте восемь вымышленных отзывов с готовыми метками тем. MCP-клиент может получить список тем, прочитать отзывы и предложить задачу для бэклога со ссылками на исходные примеры.

## Запуск / Setup

Python 3.11+.

```bash
cd integrations/product-feedback
python -m venv .venv
# Activate the virtual environment before installing dependencies.
python -m pip install -r requirements.txt
python -m unittest -v
python server.py
```

Сервер работает через stdio. В MCP-клиенте укажите путь к Python из виртуального окружения и абсолютный путь к `server.py`. API-ключ для инструментов не нужен.

## Инструменты

| Tool | Назначение |
|---|---|
| `list_feedback_themes` | Темы, количество отзывов и их ID |
| `read_theme_feedback` | Отзывы по выбранной теме |

Пример запроса клиенту: «Найди самую частую тему, прочитай отзывы и предложи задачу для бэклога с критериями приёмки. Укажи ID отзывов».

Это пример MCP, а не автономный агент. Темы размечены заранее, реальные исследования пользователей не проводились. Тесты проверяют Python-логику и вызов инструментов по протоколу. Код подготовлен с помощью ИИ.

## English

A local Python MCP server for exploring eight pre-labeled synthetic feedback records. Tools return theme counts and supporting quotes; a connected assistant can use those records to draft backlog suggestions for human review.

Uses stdio and requires no API key. Configure an MCP host to launch the virtual environment's Python executable with the absolute path to `server.py`. The AI-assisted demo is read-only and does not include an autonomous agent or Figma integration.

[Python MCP SDK documentation](https://py.sdk.modelcontextprotocol.io/v1/)
