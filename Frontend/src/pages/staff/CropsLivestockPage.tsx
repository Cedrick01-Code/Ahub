import React, { useState, useEffect } from "react"
import { Sprout } from "lucide-react"
import { operationsApi } from "../../lib/operationsApi"
import { useAnnounce } from "../../lib/announce"

type Row = Record<string, any>

export function CropsLivestockPage() {
  const [enterprises, setEnterprises] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const { announce } = useAnnounce()

  useEffect(() => {
    setLoading(true)
    operationsApi<{ data: Row }>("/dashboard")
      .then((r) => setEnterprises(r.data?.enterprises || []))
      .catch((e) => announce(e.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Sprout className="text-emerald-600" size={26} />
            Crops & Livestock in Region
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Summary of registered crop plots and livestock enterprises in your
            jurisdiction.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center justify-between">
          <span>Registered Enterprises ({enterprises.length})</span>
          <span className="size-2 rounded-full bg-emerald-500" />
        </h2>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Loading enterprises…
          </div>
        ) : enterprises.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No registered farm enterprises found.
          </div>
        ) : (
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {enterprises.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 hover:border-emerald-200 transition"
              >
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-emerald-100 text-emerald-800 font-bold">
                    <Sprout size={20} />
                  </span>
                  <div>
                    <b className="text-slate-900 capitalize font-bold text-sm sm:text-base">
                      {item._id || "Enterprise"}
                    </b>
                    <p className="text-xs text-slate-500">
                      Active regional plot classification
                    </p>
                  </div>
                </div>

                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 shrink-0">
                  {item.count} plots
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
