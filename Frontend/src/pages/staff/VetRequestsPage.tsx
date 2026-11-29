import React, { useState, useEffect } from "react"
import { Stethoscope } from "lucide-react"
import { operationsApi } from "../../lib/operationsApi"
import { useAnnounce } from "../../lib/announce"

type Row = Record<string, any>

export function VetRequestsPage({ portal = "sector" }: { portal?: string }) {
  const [visits, setVisits] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const { announce } = useAnnounce()

  const loadVisits = async () => {
    setLoading(true)
    try {
      const [legacy, modern] = await Promise.all([operationsApi<{ data: Row[] }>("/visits"), operationsApi<{ data: { items: Row[] } }>("/vet-visits?limit=100")])
      setVisits([...(legacy.data || []).map((item) => ({ ...item, workflowType: "legacy" })), ...(modern.data?.items || []).map((item) => ({ ...item, workflowType: "modern" }))].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()))
    } catch (e: any) {
      announce(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadVisits()
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Stethoscope className="text-emerald-600" size={26} />
            Veterinary Visit Requests
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Review farmer livestock checkup requests and schedule veterinary
            doctor visits.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center justify-between">
          <span>Visit Requests ({visits.length})</span>
          <span className="size-2 rounded-full bg-emerald-500" />
        </h2>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Loading visit requests…
          </div>
        ) : visits.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No veterinary visit requests recorded.
          </div>
        ) : (
          <div className="space-y-3">
            {visits.map((v) => (
              <div
                key={v._id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <b className="text-slate-900 font-bold text-sm sm:text-base">
                      {v.farmerId?.fullName || "Farmer"}
                    </b>
                    <span className="ml-2 text-xs text-slate-500">
                      · {v.workflowType === "modern" ? `${v.numberOfAnimals} ${v.animalType}` : v.enterprise || "Livestock"}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      v.status === "approved"
                        ? "bg-emerald-100 text-emerald-800"
                        : v.status === "rejected"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {v.status}
                  </span>
                </div>

                <p className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200/60">
                  <b>Farmer Concern:</b> {v.workflowType === "modern" ? `${v.title}: ${v.healthProblem} — ${v.symptomsDescription}` : v.concern}
                </p>

                {portal === "sector" && v.status === "pending" && (
                  <div className="mt-3 flex flex-wrap gap-2 pt-2 border-t border-slate-200/60">
                    <button
                      className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition min-h-[44px]"
                      onClick={async () => {
                        if (v.workflowType === "modern") await operationsApi(`/vet-visits/${v._id}`, "PATCH", { status: "accepted" })
                        else await operationsApi(`/visits/${v._id}`, "PATCH", { decision: "approved" })
                        await loadVisits()
                        announce("Vet visit request approved.")
                      }}
                    >
                      Approve Visit
                    </button>
                    <button
                      className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 transition min-h-[44px]"
                      onClick={async () => {
                        if (v.workflowType === "modern") await operationsApi(`/vet-visits/${v._id}`, "PATCH", { status: "rejected", reason: "Declined by sector officer" })
                        else await operationsApi(`/visits/${v._id}`, "PATCH", { decision: "rejected", reason: "Declined by sector officer" })
                        await loadVisits()
                        announce("Vet visit request rejected.")
                      }}
                    >
                      Reject Request
                    </button>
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
