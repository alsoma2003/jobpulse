CREATE TABLE IF NOT EXISTS stg_job_postings_raw (
  stg_id BIGSERIAL PRIMARY KEY,
  source TEXT NOT NULL,
  source_post_id TEXT NOT NULL,
  raw_payload JSONB NOT NULL,
  ingested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (source, source_post_id)
);

CREATE TABLE IF NOT EXISTS dim_company (
  company_id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS dim_location (
  location_id BIGSERIAL PRIMARY KEY,
  country TEXT NOT NULL,
  city TEXT,
  UNIQUE (country, city)
);

CREATE TABLE IF NOT EXISTS dim_skill (
  skill_id BIGSERIAL PRIMARY KEY,
  skill_name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS fact_job_posting (
  job_id BIGSERIAL PRIMARY KEY,
  source TEXT NOT NULL,
  source_post_id TEXT NOT NULL,
  title TEXT NOT NULL,
  level TEXT,
  employment_type TEXT,
  salary_min NUMERIC,
  salary_max NUMERIC,
  currency TEXT,
  posted_at TIMESTAMPTZ,
  ingested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  company_id BIGINT REFERENCES dim_company(company_id),
  location_id BIGINT REFERENCES dim_location(location_id),
  UNIQUE (source, source_post_id),
  CHECK (salary_min IS NULL OR salary_max IS NULL OR salary_min <= salary_max)
);

CREATE TABLE IF NOT EXISTS bridge_job_skill (
  job_id BIGINT NOT NULL REFERENCES fact_job_posting(job_id) ON DELETE CASCADE,
  skill_id BIGINT NOT NULL REFERENCES dim_skill(skill_id) ON DELETE CASCADE,
  PRIMARY KEY (job_id, skill_id)
);
