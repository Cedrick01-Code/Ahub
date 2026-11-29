import React, { useState, useEffect } from "react"
import { TrendingUp, Trophy } from "lucide-react"
import { operationsApi } from "../../lib/operationsApi"
import { useAnnounce } from "../../lib/announce"

type Row = Record<string, any>

export function SectorRankingsPage({ portal = "sector" }: { portal?: string }) {
  const [rankings, setRankings] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const { announce } = useAnnounce()

  useEffect(() => {
    setLoading(true)
    operationsApi<{ data: Row }>("/dashboard")
      .then((r) => setRankings(r.data?.ranking || []))
      .catch((e) => announce(e.message))
      .finally(() => setLoading(false))
  }, [portal])

  const title =
    portal === "sector"
      ? "Top Farmers in Sector"
      : portal === "district"
        ? "Top Performing Sectors"
        : portal === "province"
          ? "Top Performing Districts"
          : "Top Performing Districts Nationwide"

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <TrendingUp className="text-emerald-600" size={26} />
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Performance rankings based on verified task completion rates and
            field outputs.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center justify-between">
          <span>Rankings Directory</span>
          <Trophy size={18} className="text-amber-500" />
        </h2>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Loading rankings…
          </div>
        ) : rankings.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No task completion data available yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {rankings.map((r, i) => (
              <div
                key={r._id || i}
                className={`flex items-center justify-between rounded-xl border p-4 transition ${
                  i === 0
                    ? "border-amber-200 bg-amber-50/50"
                    : i === 1
                      ? "border-slate-200 bg-slate-50/70"
                      : i === 2
                        ? "border-orange-200 bg-orange-50/30"
                        : "border-slate-100 bg-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`grid size-8 place-items-center rounded-full text-xs font-black ${
                      i === 0
                        ? "bg-amber-400 text-amber-950"
                        : i === 1
                          ? "bg-slate-300 text-slate-800"
                          : i === 2
                            ? "bg-orange-300 text-orange-950"
                            : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    #{i + 1}
                  </span>
                  <div>
                    <b className="text-slate-900 font-bold text-sm sm:text-base">
                      {r.name || r.region || "Region"}
                    </b>
                    <p className="text-xs text-slate-500">
                      {r.region || "Sector"} · {r.score || 0} approved tasks
                    </p>
                  </div>
                </div>

                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  {r.completionRate || 100}% completion
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
