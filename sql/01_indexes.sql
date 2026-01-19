CREATE INDEX IF NOT EXISTS idx_fact_posted_at ON fact_job_posting(posted_at);
CREATE INDEX IF NOT EXISTS idx_fact_company_posted ON fact_job_posting(company_id, posted_at);
CREATE INDEX IF NOT EXISTS idx_bridge_skill ON bridge_job_skill(skill_id);
