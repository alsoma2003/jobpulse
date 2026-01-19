import FiltersBar from "./FiltersBar"
import { fetchJobs } from "@/lib/api"

export default async function JobsPage({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const sp = searchParams ? await searchParams : {}

  const company = typeof sp.company === "string" ? sp.company : undefined
  const skill = typeof sp.skill === "string" ? sp.skill : undefined
  const country = typeof sp.country === "string" ? sp.country : undefined
  const city = typeof sp.city === "string" ? sp.city : undefined

  const page =
    typeof sp.page === "string" ? Math.max(1, parseInt(sp.page, 10) || 1) : 1

  const page_size =
    typeof sp.page_size === "string"
      ? Math.min(100, Math.max(1, parseInt(sp.page_size, 10) || 20))
      : 20

  const data = await fetchJobs({ company, skill, country, city, page, page_size })

  const totalPages = Math.max(1, Math.ceil(data.total / page_size))

  const makeHref = (newPage: number) => {
    const qs = new URLSearchParams()
    if (company) qs.set("company", company)
    if (skill) qs.set("skill", skill)
    if (country) qs.set("country", country)
    if (city) qs.set("city", city)
    qs.set("page", String(newPage))
    qs.set("page_size", String(page_size))
    return `/jobs?${qs.toString()}`
  }

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Job Listings</h1>
          <p className="text-slate-600 mt-1">
            Browse jobs loaded into PostgreSQL. Use filters to refine results.
          </p>
        </div>

        {/* Filters */}
        <FiltersBar initial={{ company, skill, country, city }} />

        {/* Active filter chips */}
        {(company || skill || country || city) && (
          <div className="flex flex-wrap gap-2">
            {company && (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-sm border border-blue-100">
                Company: {company}
              </span>
            )}
            {skill && (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-sm border border-blue-100">
                Skill: {skill}
              </span>
            )}
            {country && (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-sm border border-blue-100">
                Country: {country}
              </span>
            )}
            {city && (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-sm border border-blue-100">
                City: {city}
              </span>
            )}
          </div>
        )}

        {/* Table Card */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold">Title</th>
                <th className="px-4 py-3 text-left text-sm font-semibold">Company</th>
                <th className="px-4 py-3 text-left text-sm font-semibold">Location</th>
                <th className="px-4 py-3 text-left text-sm font-semibold">Level</th>
                <th className="px-4 py-3 text-left text-sm font-semibold">Salary</th>
              </tr>
            </thead>

            <tbody>
              {data.rows.map((job) => (
                <tr
                  key={job.job_id}
                  className="border-t border-slate-200 hover:bg-blue-50 transition-colors"
                >
                  <td className="px-4 py-2 text-slate-900 font-medium">
                    {job.title}
                  </td>

                  <td className="px-4 py-2 text-slate-700">{job.company}</td>

                  <td className="px-4 py-2 text-slate-600">
                    {job.city ? `${job.city}, ` : ""}
                    {job.country}
                  </td>

                  <td className="px-4 py-2 text-slate-600 capitalize">
                    {job.level}
                  </td>

                  <td className="px-4 py-2 text-slate-900">
                    {job.salary_min && job.salary_max ? (
                      <span className="font-semibold text-blue-600">
                        {job.salary_min}–{job.salary_max} {job.currency}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Page <span className="font-semibold text-slate-700">{page}</span> of{" "}
            <span className="font-semibold text-slate-700">{totalPages}</span>
          </p>

          <div className="flex gap-2">
            <a
              href={makeHref(page - 1)}
              className={`px-3 py-2 text-sm rounded-lg border border-slate-200 ${
                page <= 1
                  ? "pointer-events-none opacity-50"
                  : "hover:bg-slate-50 text-slate-700"
              }`}
            >
              Prev
            </a>

            <a
              href={makeHref(page + 1)}
              className={`px-3 py-2 text-sm rounded-lg border border-slate-200 ${
                page >= totalPages
                  ? "pointer-events-none opacity-50"
                  : "hover:bg-slate-50 text-slate-700"
              }`}
            >
              Next
            </a>
          </div>
        </div>

        {/* Footer */}
        <p className="text-sm text-slate-500">
          Showing {data.rows.length} of {data.total} jobs
        </p>
      </div>
    </div>
  )
}
