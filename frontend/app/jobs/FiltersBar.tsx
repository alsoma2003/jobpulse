"use client"

import { useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"

type Filters = {
  company?: string
  skill?: string
  country?: string
  city?: string
}

export default function FiltersBar({ initial }: { initial: Filters }) {
  const router = useRouter()
  const sp = useSearchParams()

  const [company, setCompany] = useState(initial.company ?? "")
  const [skill, setSkill] = useState(initial.skill ?? "")
  const [country, setCountry] = useState(initial.country ?? "")
  const [city, setCity] = useState(initial.city ?? "")

  const hasAny = useMemo(
    () => Boolean(company || skill || country || city),
    [company, skill, country, city]
  )

  function apply() {
    const qs = new URLSearchParams(sp.toString())

    // reset page when changing filters
    qs.delete("page")

    const setOrDelete = (key: string, value: string) => {
      const v = value.trim()
      if (v) qs.set(key, v)
      else qs.delete(key)
    }

    setOrDelete("company", company)
    setOrDelete("skill", skill)
    setOrDelete("country", country)
    setOrDelete("city", city)

    router.push(`/jobs?${qs.toString()}`)
  }

  function clear() {
    setCompany("")
    setSkill("")
    setCountry("")
    setCity("")
    router.push("/jobs")
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") apply()
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
      <div className="grid gap-3 md:grid-cols-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Company
          </label>
          <input
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="e.g. SpaceX"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-300"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Skill
          </label>
          <input
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="e.g. Python"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-300"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Country
          </label>
          <input
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="e.g. USA"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-300"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            City
          </label>
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="e.g. Austin"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-300"
          />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <p className="text-xs text-slate-500">
          Tip: press <span className="font-semibold">Enter</span> to apply.
        </p>

        <div className="flex gap-2">
          <button
            onClick={clear}
            disabled={!hasAny}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-transparent"
          >
            Clear
          </button>
          <button
            onClick={apply}
            className="px-3 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  )
}
