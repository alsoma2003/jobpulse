import { Job, JobsResponse } from "./types"

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"

type FetchJobsParams = {
  company?: string
  skill?: string
  country?: string
  city?: string
  page?: number
  page_size?: number
}

export async function fetchJobs(
  params: FetchJobsParams = {}
): Promise<JobsResponse> {
  const qs = new URLSearchParams()

  if (params.company) qs.set("company", params.company)
  if (params.skill) qs.set("skill", params.skill)
  if (params.country) qs.set("country", params.country)
  if (params.city) qs.set("city", params.city)

  qs.set("page", String(params.page ?? 1))
  qs.set("page_size", String(params.page_size ?? 20))

  const res = await fetch(`${API_BASE}/jobs?${qs.toString()}`, {
    cache: "no-store",
  })

  if (!res.ok) {
    throw new Error(`Failed to fetch jobs: ${res.status}`)
  }

  const data: JobsResponse = await res.json()
  return data
}
