
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from .db import get_conn


SCHEMA_SQL_PATH = Path(__file__).resolve().parents[2] / "sql" / "00_schema.sql"


def _read_json(path: Path) -> list[dict[str, Any]]:
    return json.loads(path.read_text(encoding="utf-8"))

def _read_jsonl(path: Path):
    with path.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                yield json.loads(line)


def ensure_schema() -> None:
    """
    Runs sql/00_schema.sql if present. If you already created tables, this is safe (IF NOT EXISTS).
    """
    sql_file = SCHEMA_SQL_PATH
    if not sql_file.exists():
        
        return

    sql = sql_file.read_text(encoding="utf-8")
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(sql)
        conn.commit()


def ingest_sample(path: str = "data/sample_jobs.json") -> dict[str, int]:
    """
    Loads jobs from a local JSON file into:
      - stg_job_postings_raw (raw_payload JSONB)
      - dim_company, dim_location, dim_skill
      - fact_job_posting
      - bridge_job_skill
    Uses UPSERT patterns to avoid duplicates.
    """
    file_path = Path(path)
    # auto-detect: .jsonl => streaming
    if file_path.suffix.lower() == ".jsonl":
        jobs = _read_jsonl(file_path)
        rows_in_file = 0
    else:
        jobs = _read_json(file_path)
        rows_in_file = len(jobs)

    inserted_stg = 0
    upserted_facts = 0
    upserted_bridges = 0

    with get_conn() as conn:
        with conn.cursor() as cur:
            for job in jobs:
                if file_path.suffix.lower() == ".jsonl":
                    rows_in_file += 1
                source = job["source"]
                source_post_id = job["source_post_id"]

                # 1) STAGING (dedupe by UNIQUE(source, source_post_id))
                cur.execute(
                    """
                    INSERT INTO stg_job_postings_raw (source, source_post_id, raw_payload)
                    VALUES (%s, %s, %s::jsonb)
                    ON CONFLICT (source, source_post_id) DO NOTHING
                    """,
                    (source, source_post_id, json.dumps(job)),
                )
                inserted_stg += cur.rowcount  # 1 if inserted, 0 if duplicate

                # 2) UPSERT DIM: company
                cur.execute(
                    """
                    INSERT INTO dim_company (name)
                    VALUES (%s)
                    ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
                    RETURNING company_id
                    """,
                    (job["company"],),
                )
                company_id = cur.fetchone()[0]

                # 3) UPSERT DIM: location
                country = job["country"] or "Unknown"
                city = job.get("city")
                cur.execute(
                    """
                    INSERT INTO dim_location (country, city)
                    VALUES (%s, %s)
                    ON CONFLICT (country, city) 
                    DO UPDATE SET country = EXCLUDED.country
                    RETURNING location_id
                    """,
                    (country, city)
                )
                location_id = cur.fetchone()[0]

                # 4) FACT UPSERT (dedupe by UNIQUE(source, source_post_id))
                cur.execute(
                    """
                    INSERT INTO fact_job_posting (
                      source, source_post_id, title, level, employment_type,
                      salary_min, salary_max, currency, posted_at,
                      company_id, location_id
                    )
                    VALUES (
                      %s, %s, %s, %s, %s,
                      %s, %s, %s, %s,
                      %s, %s
                    )
                    ON CONFLICT (source, source_post_id)
                    DO UPDATE SET
                      title = EXCLUDED.title,
                      level = EXCLUDED.level,
                      employment_type = EXCLUDED.employment_type,
                      salary_min = EXCLUDED.salary_min,
                      salary_max = EXCLUDED.salary_max,
                      currency = EXCLUDED.currency,
                      posted_at = EXCLUDED.posted_at,
                      company_id = EXCLUDED.company_id,
                      location_id = EXCLUDED.location_id
                    RETURNING job_id
                    """,
                    (
                        source,
                        source_post_id,
                        job["title"],
                        job.get("level"),
                        job.get("employment_type"),
                        job.get("salary_min"),
                        job.get("salary_max"),
                        job.get("currency"),
                        job.get("posted_at"),
                        company_id,
                        location_id,
                    ),
                )
                job_id = cur.fetchone()[0]
                upserted_facts += 1

                # 5) SKILLS (dim_skill + bridge)
                skills = job.get("skills") or []
                for sk in skills:
                    sk_norm = str(sk).strip().lower()
                    if not sk_norm:
                        continue

                    cur.execute(
                        """
                        INSERT INTO dim_skill (skill_name)
                        VALUES (%s)
                        ON CONFLICT (skill_name) DO UPDATE SET skill_name = EXCLUDED.skill_name
                        RETURNING skill_id
                        """,
                        (sk_norm,),
                    )
                    skill_id = cur.fetchone()[0]

                    cur.execute(
                        """
                        INSERT INTO bridge_job_skill (job_id, skill_id)
                        VALUES (%s, %s)
                        ON CONFLICT (job_id, skill_id) DO NOTHING
                        """,
                        (job_id, skill_id),
                    )
                    upserted_bridges += cur.rowcount

        conn.commit()

    return {
        "rows_in_file": rows_in_file,
        "inserted_staging": inserted_stg,
        "upserted_facts": upserted_facts,
        "inserted_bridge_rows": upserted_bridges,
    }
