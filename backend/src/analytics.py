from __future__ import annotations

from .db import get_conn


def top_companies(limit: int = 10):
    sql = """
    WITH company_counts AS (
      SELECT
        c.name AS company,
        COUNT(DISTINCT f.job_id) AS jobs
      FROM fact_job_posting f
      JOIN dim_company c ON c.company_id = f.company_id
      GROUP BY c.name
    )
    SELECT company, jobs
    FROM company_counts
    ORDER BY jobs DESC, company ASC
    LIMIT %s;
    """
    with get_conn() as conn, conn.cursor() as cur:
        cur.execute(sql, (limit,))
        rows = cur.fetchall()
    return [{"company": r[0], "jobs": r[1]} for r in rows]


def top_locations(limit: int = 10):
    sql = """
    WITH loc_counts AS (
      SELECT
        l.country,
        l.city,
        COUNT(DISTINCT f.job_id) AS jobs
      FROM fact_job_posting f
      JOIN dim_location l ON l.location_id = f.location_id
      GROUP BY l.country, l.city
    )
    SELECT country, city, jobs
    FROM loc_counts
    ORDER BY jobs DESC, country ASC, city ASC
    LIMIT %s;
    """
    with get_conn() as conn, conn.cursor() as cur:
        cur.execute(sql, (limit,))
        rows = cur.fetchall()
    return [{"country": r[0], "city": r[1], "jobs": r[2]} for r in rows]


def top_skills(limit: int = 15):
    sql = """
    WITH skill_counts AS (
      SELECT
        s.skill_name,
        COUNT(DISTINCT bjs.job_id) AS jobs
      FROM bridge_job_skill bjs
      JOIN dim_skill s ON s.skill_id = bjs.skill_id
      GROUP BY s.skill_name
    )
    SELECT skill_name, jobs
    FROM skill_counts
    ORDER BY jobs DESC, skill_name ASC
    LIMIT %s;
    """
    with get_conn() as conn, conn.cursor() as cur:
        cur.execute(sql, (limit,))
        rows = cur.fetchall()
    return [{"skill": r[0], "jobs": r[1]} for r in rows]
