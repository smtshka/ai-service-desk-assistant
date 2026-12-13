"""Read-only Figma review adapter. Comments are data, never instructions."""
import json
import os
import re
from collections import defaultdict
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

FIXTURE = Path(__file__).with_name("figma_fixture.json")
THEMES = {
    "Навигация": ("навигац", "меню", "поиск", "navigation", "menu", "search"),
    "Доступность": ("контраст", "клавиатур", "шрифт", "contrast", "keyboard", "font"),
    "Формы": ("форм", "поле", "валидац", "form", "field", "validation"),
    "Состояния интерфейса": ("загруз", "ошиб", "пуст", "loading", "error", "empty"),
}


def read_comments(file_key=None):
    if file_key is None:
        return json.loads(FIXTURE.read_text(encoding="utf-8")), "synthetic"
    if not re.fullmatch(r"[A-Za-z0-9]{1,128}", file_key):
        raise ValueError("Укажите только ключ файла Figma")
    # Explicit local allowlist prevents a model from choosing arbitrary files.
    if file_key != os.getenv("FIGMA_FILE_KEY"):
        raise ValueError("Файл не разрешён в FIGMA_FILE_KEY")
    token = os.getenv("FIGMA_TOKEN")
    if not token:
        raise ValueError("FIGMA_TOKEN не задан")
    request = Request(
        f"https://api.figma.com/v1/files/{file_key}/comments",
        headers={"X-Figma-Token": token, "Accept": "application/json"},
    )
    try:
        with urlopen(request, timeout=15) as response:
            payload = response.read(2_000_001)
            if len(payload) > 2_000_000:
                raise ValueError("Ответ Figma слишком большой")
            return json.loads(payload), "figma"
    except HTTPError as exc:
        raise RuntimeError(f"Figma API: HTTP {exc.code}") from None
    except URLError:
        raise RuntimeError("Figma API недоступен") from None


def review_comments(payload, source):
    groups = defaultdict(list)
    seen = set()
    for item in payload["comments"]:
        if item.get("resolved_at"):
            continue
        comment_id = str(item.get("id", ""))
        message = item.get("message")
        if not comment_id or comment_id in seen or not isinstance(message, str) or not message.strip():
            continue
        seen.add(comment_id)
        text = message.lower()
        matches = [theme for theme, words in THEMES.items() if any(word in text for word in words)]
        theme = matches[0] if len(matches) == 1 else "Требует уточнения"
        groups[theme].append(comment_id)
    return {
        "source": source,
        "method": "keyword grouping; not an LLM assessment",
        "total": len(seen),
        "backlog_drafts": [
            {
                "title": f"Разобрать замечания: {theme}",
                "theme": theme,
                "evidence_ids": ids,
                "acceptance_criteria": [
                    "Проверить исходные комментарии и согласовать проблему с дизайнером",
                    "Согласовать изменения и проверить их на макете",
                ],
                "status": "needs_human_review",
            }
            for theme, ids in sorted(groups.items(), key=lambda pair: (-len(pair[1]), pair[0]))
        ],
    }


def create_review(file_key=None):
    payload, source = read_comments(file_key)
    return review_comments(payload, source)


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Сгруппировать замечания к макету")
    parser.add_argument("--file-key", help="Разрешённый ключ Figma; без него используется синтетический пример")
    args = parser.parse_args()
    print(json.dumps(create_review(args.file_key), ensure_ascii=False, indent=2))
