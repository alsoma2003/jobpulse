from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests


MUSE_BASE = "https://www.themuse.com/api/public/jobs"


def _iso_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _pick_location(locations: list[dict[str, Any]]) -> tuple[str | None, str | None]:
    """
    Muse gives location as a single string in locations[0]["name"].
    We'll try to parse "City, Country" format.
    Returns (country, city).
    """
    if not locations:
        return "Unknown", None

    name = (locations[0].get("name") or "").strip()
    if not name:
        return "Unknown", None

    # Common formats:
    # - "Madrid, Spain"
    # - "New York City Metro Area"
    # - "Remote"
    parts = [p.strip() for p in name.split(",") if p.strip()]

    if len(parts) >= 2:
        city = parts[0]
        country = parts[-1]
        return country, city

    # If no comma, treat as city-like text and set country Unknown
    return "Unknown", name



def _extract_skills(job: dict[str, Any]) -> list[str]:
    """
    Muse doesn't provide explicit 'skills'. We'll infer from categories/levels if you want,
    but simplest: use categories + levels as tags.
    """
    skills: list[str] = []

    for c in job.get("categories", []) or []:
        n = (c.get("name") or "").strip().lower()
        if n:
            skills.append(n)

    for l in job.get("levels", []) or []:
        n = (l.get("name") or "").strip().lower()
        if n and n not in skills:
            skills.append(n)

    # de-dup
    return sorted(set(skills))


def muse_to_jobpulse(job: dict[str, Any]) -> dict[str, Any]:
    """
    Normalize Muse job payload into your JobPulse shape.
    """
    company = (job.get("company", {}) or {}).get("name") or "Unknown"
    country, city = _pick_location(job.get("locations") or [])

    posted_at = job.get("publication_date")  # ISO string

    return {
        "source": "muse",
        "source_post_id": str(job.get("id")),
        "title": job.get("name"),
        "company": company,
        "country": country,
        "city": city,
        "skills": _extract_skills(job),
        "level": (job.get("levels") or [{}])[0].get("name") if job.get("levels") else None,
        "employment_type": None,  # Muse doesn't provide consistent employment type
        "salary_min": None,
        "salary_max": None,
        "currency": None,
        "posted_at": posted_at,
        "extracted_at": _iso_now(),
    }


def fetch_muse_page(page: int, query: str | None = None) -> dict[str, Any]:
    params = {"page": page}
    if query:
        params["query"] = query

    r = requests.get(MUSE_BASE, params=params, timeout=30)
    r.raise_for_status()
    return r.json()


def extract_to_jsonl(
    out_path: str = "data/jobs_muse.jsonl",
    pages: int = 10,
    query: str | None = "data engineer",
    sleep_s: float = 0.2,
) -> dict[str, Any]:
    """
    Downloads pages from The Muse and writes normalized records to JSONL.
    Each page ~20 jobs. 50 pages ~1000 jobs (approx).
    """
    out_file = Path(out_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)

    total_written = 0
    seen_ids: set[str] = set()

    with out_file.open("w", encoding="utf-8") as f:
        for p in range(1, pages + 1):
            payload = fetch_muse_page(p, query=query)
            results = payload.get("results") or []

            for raw in results:
                rec = muse_to_jobpulse(raw)
                sid = rec["source_post_id"]
                if sid in seen_ids:
                    continue
                seen_ids.add(sid)

                f.write(json.dumps(rec, ensure_ascii=False) + "\n")
                total_written += 1

            time.sleep(sleep_s)

    return {"out_path": str(out_file), "pages": pages, "query": query, "written": total_written}


if __name__ == "__main__":
    # Example run:
    res = extract_to_jsonl(pages=5, query="data engineer")
    print(res)
