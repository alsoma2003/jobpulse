const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"

export type TopCompanyRow = { company: string; jobs: number }
export type TopLocationRow = { country: string; city: string | null; jobs: number }
export type TopSkillRow = { skill: string; jobs: number }

async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) throw new Error(`Request failed: ${res.status}`)
  return res.json()
}

export async function fetchTopCompanies(limit = 10) {
  return fetchJSON<{ limit: number; rows: TopCompanyRow[] }>(
    `${API_BASE}/analytics/top-companies?limit=${limit}`
  )
}

export async function fetchTopLocations(limit = 10) {
  return fetchJSON<{ limit: number; rows: TopLocationRow[] }>(
    `${API_BASE}/analytics/top-locations?limit=${limit}`
  )
}

export async function fetchTopSkills(limit = 15) {
  return fetchJSON<{ limit: number; rows: TopSkillRow[] }>(
    `${API_BASE}/analytics/top-skills?limit=${limit}`
  )
}
