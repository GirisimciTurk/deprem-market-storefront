"use client"

import { useState } from "react"
import { monthLabel, statementCsvHref } from "@lib/util/marketer"

/** Ay seçip aylık ekstreyi (Excel'in açtığı CSV) indirme. */
export default function StatementDownload({ months }: { months: string[] }) {
  const [month, setMonth] = useState(months[0] ?? "")
  if (!month) return null

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor="ekstre-ay">
        Ekstre ayı
      </label>
      <select
        id="ekstre-ay"
        value={month}
        onChange={(e) => setMonth(e.target.value)}
        className="min-h-[40px] rounded-lg border border-ui-border-base bg-white px-3 py-2 text-sm"
      >
        {months.map((m) => (
          <option key={m} value={m}>
            {monthLabel(m)}
          </option>
        ))}
      </select>
      <a
        href={statementCsvHref(month)}
        download
        className="inline-flex min-h-[40px] items-center rounded-lg bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700"
      >
        Ekstreyi indir (Excel)
      </a>
    </div>
  )
}
