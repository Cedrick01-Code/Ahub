import React, { useState, useEffect } from "react"
import { Users, Search, MapPin, Sprout } from "lucide-react"
import { operationsApi } from "../../lib/operationsApi"
import { useAnnounce } from "../../lib/announce"

type Row = Record<string, any>

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm shadow-xs transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-100"

export function FarmersJurisdictionPage() {
  const [farmers, setFarmers] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState("")
  const { announce } = useAnnounce()

  useEffect(() => {
    setLoading(true)
    operationsApi<{ data: Row }>("/dashboard")
      .then((r) => setFarmers(r.data?.farmers || []))
      .catch((e) => announce(e.message))
      .finally(() => setLoading(false))
  }, [])

  const filtered = farmers.filter((f) =>
    `${f.fullName} ${f.sector} ${f.district} ${f.province}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="text-emerald-600" size={26} />
            Farmers in Jurisdiction
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Registered farmers, location tags, and associated enterprises.
          </p>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
          <Search size={18} />
        </div>
        <input
          type="search"
          className={`${inputClass} pl-10`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search farmer name, sector, district, or province..."
        />
      </div>

      {/* Farmers List / Card Grid */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Registered Farmers ({filtered.length})
          </h2>
          <span className="size-2 rounded-full bg-emerald-500" />
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Loading farmer records…
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No farmers found matching "{query}".
          </div>
        ) : (
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((f) => (
              <div
                key={f._id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 hover:border-emerald-200 hover:bg-emerald-50/30 transition flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <b className="text-slate-900 font-bold text-sm sm:text-base">
                      {f.fullName}
                    </b>
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md uppercase">
                      Active
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-slate-600 flex items-center gap-1.5">
                    <MapPin size={14} className="text-slate-400 shrink-0" />
                    <span>
                      {[f.sector, f.district, f.province]
                        .filter(Boolean)
                        .join(" · ") || "Location N/A"}
                    </span>
                  </div>
                </div>

                {f.enterpriseIds && f.enterpriseIds.length > 0 && (
                  <div className="pt-2 border-t border-slate-200/60 flex items-center gap-1.5 text-xs text-emerald-800 font-medium">
                    <Sprout size={14} className="shrink-0 text-emerald-600" />
                    <span className="truncate">
                      {f.enterpriseIds.join(", ")}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
