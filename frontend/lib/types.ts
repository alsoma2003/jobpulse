export type Job = {
  job_id: number
  source: string
  source_post_id: string
  title: string
  level: string | null
  employment_type: string | null
  salary_min: number | null
  salary_max: number | null
  currency: string | null
  posted_at: string | null
  ingested_at: string
  company: string | null
  country: string | null
  city: string | null
}

export type JobsResponse = {
  page: number
  page_size: number
  total: number
  rows: Job[]
}
