import Link from "next/link"
import BarChartCard from "@/components/BarChartCard"

import {
  fetchTopCompanies,
  fetchTopLocations,
  fetchTopSkills,
} from "@/lib/analytics"

function Card({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        {subtitle ? (
          <p className="text-sm text-slate-600 mt-1">{subtitle}</p>
        ) : null}
      </div>
      {children}
    </div>
  )
}

function SimpleTable({
  headers,
  rows,
  highlightLastNumeric = false,
}: {
  headers: string[]
  rows: React.ReactNode[][]
  highlightLastNumeric?: boolean
}) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border border-slate-200 rounded-lg overflow-hidden">
        <thead className="bg-slate-100 text-slate-700">
          <tr>
            {headers.map((h) => (
              <th key={h} className="px-4 py-3 text-left text-sm font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((r, i) => (
            <tr
              key={i}
              className="border-t border-slate-200 hover:bg-blue-50 transition-colors"
            >
              {r.map((cell, j) => {
                const isLast = j === r.length - 1
                const shouldHighlight =
                  highlightLastNumeric && isLast && typeof cell === "number"

                return (
                  <td
                    key={j}
                    className={`px-4 py-2 text-sm ${
                      shouldHighlight
                        ? "font-semibold text-blue-600"
                        : "text-slate-700"
                    }`}
                  >
                    {cell ?? "—"}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default async function AnalyticsPage() {
  const [companies, locations, skills] = await Promise.all([
    fetchTopCompanies(10),
    fetchTopLocations(10),
    fetchTopSkills(15),
  ])

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-10">
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Analytics</h1>
          <p className="text-slate-600 mt-1">
            Click any item to filter job listings.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card title="Top Companies" subtitle="Companies with the most job postings">
            <BarChartCard
              data={companies.rows.map((x) => ({
                label: x.company,
                value: x.jobs,
              }))}
            />
          <div className="my-4 border-t border-slate-200" />
            <SimpleTable
              headers={["Company", "Jobs"]}
              rows={companies.rows.map((x) => [
                <Link
                  key={x.company}
                  href={`/jobs?company=${encodeURIComponent(x.company)}`}
                  className="text-blue-600 hover:underline font-medium"
                >
                  {x.company}
                </Link>,
                x.jobs,
              ])}
              highlightLastNumeric
              
            />
          </Card>

          <Card title="Top Locations" subtitle="Most frequent (country, city)">
              <BarChartCard
                data={locations.rows.map((x) => ({
                  label: x.country,
                  value: x.jobs,
                }))}
              />
            <div className="my-4 border-t border-slate-200" />
            <SimpleTable
              headers={["Country", "City", "Jobs"]}
              rows={locations.rows.map((x) => [
                <Link
                  key={`${x.country}-${x.city ?? ""}`}
                  href={`/jobs?country=${encodeURIComponent(x.country)}${
                    x.city ? `&city=${encodeURIComponent(x.city)}` : ""
                  }`}
                  className="text-blue-600 hover:underline font-medium"
                >
                  {x.country}
                </Link>,
                x.city,
                x.jobs,
              ])}
              highlightLastNumeric
            />
          </Card>

          <div className="md:col-span-2">
            <Card title="Top Skills" subtitle="Most common tags/skills across jobs">
                <BarChartCard
                    data={skills.rows.map((x) => ({
                      label: x.skill,
                      value: x.jobs,
                    }))}
                  />
              <div className="my-4 border-t border-slate-200" />

              <SimpleTable
                headers={["Skill", "Jobs"]}
                rows={skills.rows.map((x) => [
                  <Link
                    key={x.skill}
                    href={`/jobs?skill=${encodeURIComponent(x.skill)}`}
                    className="text-blue-600 hover:underline font-medium"
                  >
                    {x.skill}
                  </Link>,
                  x.jobs,
                ])}
                highlightLastNumeric
              />
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
