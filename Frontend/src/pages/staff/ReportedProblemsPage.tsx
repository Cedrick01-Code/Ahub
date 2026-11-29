import React, { useState, useEffect } from "react"
import { CircleAlert } from "lucide-react"
import { operationsApi } from "../../lib/operationsApi"
import { useAnnounce } from "../../lib/announce"

type Row = Record<string, any>

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm shadow-xs transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-100"

export function ReportedProblemsPage() {
  const [problems, setProblems] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const { announce } = useAnnounce()

  const loadProblems = async () => {
    setLoading(true)
    try {
      const [legacy, modern] = await Promise.all([operationsApi<{ data: Row[] }>("/problems"), operationsApi<{ data: { items: Row[] } }>("/issues?limit=100")])
      setProblems([...(legacy.data || []).map((item) => ({ ...item, workflowType: "legacy" })), ...(modern.data?.items || []).map((item) => ({ ...item, workflowType: "modern" }))].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()))
    } catch (e: any) {
      announce(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadProblems()
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <CircleAlert className="text-rose-600" size={26} />
            Reported Field Problems & Outbreaks
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Pest infestations, crop diseases, and field reports submitted by
            farmers.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center justify-between">
          <span>Reported Issues ({problems.length})</span>
          <span className="size-2 rounded-full bg-rose-500" />
        </h2>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Loading issues…
          </div>
        ) : problems.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No reported problems recorded.
          </div>
        ) : (
          <div className="space-y-3">
            {problems.map((p) => (
              <div
                key={p._id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <b className="text-slate-900 font-bold text-sm sm:text-base">
                      {p.title}
                    </b>
                    <span className="ml-2 text-xs text-slate-500">
                      · {p.farmerId?.fullName || "Farmer"}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      p.status === "solved"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {p.status}
                  </span>
                </div>

                <p className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200/60">
                  {p.workflowType === "modern" ? `${p.category} · ${p.urgency}: ${p.description}` : p.description}
                </p>

                {(p.workflowType === "modern" ? !["resolved", "closed"].includes(p.status) : p.status !== "solved") && (
                  <form
                    className="mt-3 flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-200/60"
                    onSubmit={async (e) => {
                      e.preventDefault()
                      const resolution = new FormData(e.currentTarget).get(
                        "resolution",
                      ) as string
                      if (p.workflowType === "modern") await operationsApi(`/issues/${p._id}`, "PATCH", { status: "resolved", resolution, response: resolution })
                      else await operationsApi(`/problems/${p._id}`, "PATCH", { status: "solved", resolution })
                      await loadProblems()
                      announce("Issue marked as resolved.")
                    }}
                  >
                    <input
                      name="resolution"
                      required
                      className={inputClass}
                      placeholder="Resolution or field advice provided…"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition shrink-0 min-h-[44px]"
                    >
                      Mark Resolved
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
