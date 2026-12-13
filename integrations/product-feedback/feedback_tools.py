"""Read-only operations on a bundled, synthetic product feedback dataset."""
import json
from collections import Counter
from pathlib import Path

_DATA = Path(__file__).with_name("feedback.json")


def load_feedback():
    return json.loads(_DATA.read_text(encoding="utf-8"))


def summarize_feedback():
    records = load_feedback()
    counts = Counter(row["theme"] for row in records)
    return {
        "dataset": "synthetic",
        "total": len(records),
        "themes": [
            {
                "theme": theme,
                "count": count,
                "evidence_ids": [row["id"] for row in records if row["theme"] == theme],
            }
            for theme, count in sorted(counts.items(), key=lambda pair: (-pair[1], pair[0]))
        ],
    }


def get_feedback(theme: str, limit: int = 5):
    if not 1 <= limit <= 20:
        raise ValueError("limit must be between 1 and 20")
    records = [row for row in load_feedback() if row["theme"] == theme]
    return {"dataset": "synthetic", "theme": theme, "total": len(records), "items": records[:limit]}
