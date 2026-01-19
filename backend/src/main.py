from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from .db import get_conn
from .ingest import ensure_schema, ingest_sample
from typing import Optional
from .analytics import top_companies, top_locations, top_skills


app = FastAPI(title="JobPulse API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/analytics/top-companies")
def api_top_companies(limit: int = 10):
    return {"limit": limit, "rows": top_companies(limit)}


@app.get("/analytics/top-locations")
def api_top_locations(limit: int = 10):
    return {"limit": limit, "rows": top_locations(limit)}


@app.get("/analytics/top-skills")
def api_top_skills(limit: int = 15):
    return {"limit": limit, "rows": top_skills(limit)}


@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/ingest/run")
def run_ingest():
    ensure_schema()
    result = ingest_sample("data/sample_jobs.json")
    return {"status": "ok", "result": result}

@app.post("/ingest/run_big")
def run_ingest_big():
    ensure_schema()
    result = ingest_sample("data/jobs_muse.jsonl")
    return {"status": "ok", "result": result}


@app.get("/jobs")
def list_jobs(
    company: Optional[str] = None,
    skill: Optional[str] = None,
    country: Optional[str] = None,
    city: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    offset = (page - 1) * page_size

    # Shared filters
    where = []
    params = {}

    join_skill = ""
    if skill:
        join_skill = """
        JOIN bridge_job_skill bjs ON bjs.job_id = f.job_id
        JOIN dim_skill s ON s.skill_id = bjs.skill_id
        """
        where.append("s.skill_name ILIKE %(skill)s")
        params["skill"] = f"%{skill}%"

    if company:
        where.append("c.name ILIKE %(company)s")
        params["company"] = f"%{company}%"

    if date_from:
        where.append("f.posted_at >= %(date_from)s")
        params["date_from"] = date_from
    
    if date_to:
        where.append("f.posted_at <= %(date_to)s")
        params["date_to"] = date_to

    if country:
        where.append("l.country ILIKE %(country)s")
        params["country"] = f"%{country}%"

    if city:
        where.append("l.city ILIKE %(city)s")
        params["city"] = f"%{city}%"

    where_sql = (" WHERE " + " AND ".join(where)) if where else ""

    # 1) Count query (clean + correct)
    count_sql = f"""
    SELECT COUNT(DISTINCT f.job_id)
    FROM fact_job_posting f
    LEFT JOIN dim_company c ON c.company_id = f.company_id
    LEFT JOIN dim_location l ON l.location_id = f.location_id
    {join_skill}
    {where_sql}
    """

    # 2) Data query
    data_sql = f"""
    SELECT
      f.job_id,
      f.source,
      f.source_post_id,
      f.title,
      f.level,
      f.employment_type,
      f.salary_min,
      f.salary_max,
      f.currency,
      f.posted_at,
      f.ingested_at,
      c.name AS company,
      l.country,
      l.city
    FROM fact_job_posting f
    LEFT JOIN dim_company c ON c.company_id = f.company_id
    LEFT JOIN dim_location l ON l.location_id = f.location_id
    {join_skill}
    {where_sql}
    ORDER BY f.posted_at DESC NULLS LAST, f.ingested_at DESC
    LIMIT %(limit)s OFFSET %(offset)s
    """

    params_with_paging = dict(params)
    params_with_paging["limit"] = page_size
    params_with_paging["offset"] = offset

    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(count_sql, params)
            total = cur.fetchone()[0]

            cur.execute(data_sql, params_with_paging)
            rows = cur.fetchall()

    out = []
    for r in rows:
        out.append(
            {
                "job_id": r[0],
                "source": r[1],
                "source_post_id": r[2],
                "title": r[3],
                "level": r[4],
                "employment_type": r[5],
                "salary_min": float(r[6]) if r[6] is not None else None,
                "salary_max": float(r[7]) if r[7] is not None else None,
                "currency": r[8],
                "posted_at": r[9].isoformat() if r[9] is not None else None,
                "ingested_at": r[10].isoformat() if r[10] is not None else None,
                "company": r[11],
                "country": r[12],
                "city": r[13],
            }
        )

    return {"page": page, "page_size": page_size, "total": total, "rows": out}

