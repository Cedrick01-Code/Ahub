import React, { useState, useEffect } from "react"
import {
  Users,
  ClipboardCheck,
  Stethoscope,
  CircleAlert,
  Activity,
  ArrowRight,
} from "lucide-react"
import { operationsApi } from "../../lib/operationsApi"
import { useAnnounce } from "../../lib/announce"
import { Link } from "react-router-dom"

type Row = Record<string, any>

export function SectorOverviewPage({ portal = "sector" }: { portal?: string }) {
  const [dashboard, setDashboard] = useState<Row | null>(null)
  const [loading, setLoading] = useState(true)
  const { announce } = useAnnounce()

  useEffect(() => {
    setLoading(true)
    operationsApi<{ data: Row }>("/dashboard")
      .then((r) => setDashboard(r.data))
      .catch((e) => announce(e.message))
      .finally(() => setLoading(false))
  }, [portal])

  const farmersCount = dashboard?.farmers?.length || 0
  const tasks = dashboard?.tasks || []
  const submittedTasksCount = tasks.filter(
    (t: Row) => t.status === "submitted",
  ).length
  const metrics = dashboard?.metrics || {}

  const regionName =
    portal === "sector"
      ? "Sector"
      : portal === "district"
        ? "District"
        : portal === "province"
          ? "Province"
          : "National"

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Activity className="text-emerald-600" size={26} />
            {regionName} Operational Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Real-time status, field metrics, and administrative control.
          </p>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-emerald-200 transition">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <Users size={20} />
            </span>
            <div>
              <p className="text-xl sm:text-2xl font-black text-slate-900">
                {farmersCount}
              </p>
              <p className="text-[11px] sm:text-xs font-semibold text-slate-500">
                Farmers Monitored
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-emerald-200 transition">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-blue-700">
              <ClipboardCheck size={20} />
            </span>
            <div>
              <div className="flex items-baseline gap-1">
                <span className="text-xl sm:text-2xl font-black text-slate-900">
                  {submittedTasksCount}
                </span>
                <span className="text-xs text-slate-400">/ {tasks.length}</span>
              </div>
              <p className="text-[11px] sm:text-xs font-semibold text-slate-500">
                Field Submissions
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-emerald-200 transition">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-amber-50 text-amber-700">
              <Stethoscope size={20} />
            </span>
            <div>
              <p className="text-xl sm:text-2xl font-black text-slate-900">
                {metrics.pendingVisits || 0}
              </p>
              <p className="text-[11px] sm:text-xs font-semibold text-slate-500">
                Pending Vet Visits
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-emerald-200 transition">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-rose-50 text-rose-700">
              <CircleAlert size={20} />
            </span>
            <div>
              <p className="text-xl sm:text-2xl font-black text-slate-900">
                {metrics.openProblems || 0}
              </p>
              <p className="text-[11px] sm:text-xs font-semibold text-slate-500">
                Open Field Issues
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Metrics Breakdown */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center justify-between">
          <span>{regionName} System Metrics</span>
          <span className="size-2 rounded-full bg-emerald-500" />
        </h2>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Loading metrics…
          </div>
        ) : Object.keys(metrics).length === 0 ? (
          <p className="text-xs text-slate-500">
            No metric summary data available.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {Object.entries(metrics).map(([k, v]) => (
              <div
                key={k}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3.5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {k.replace(/[A-Z]/g, " $&")}
                </p>
                <b className="mt-1 block text-lg sm:text-xl font-extrabold text-slate-900">
                  {String(v)}
                </b>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Link
          to={`/${portal}/farmers`}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-emerald-300 hover:shadow-md transition flex items-center justify-between group"
        >
          <div>
            <h3 className="font-bold text-slate-900 text-sm group-hover:text-emerald-700 transition">
              Farmers Directory
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              View registered farmers in your jurisdiction
            </p>
          </div>
          <ArrowRight
            size={18}
            className="text-slate-400 group-hover:text-emerald-600 transition"
          />
        </Link>

        <Link
          to={`/${portal}/tasks`}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-emerald-300 hover:shadow-md transition flex items-center justify-between group"
        >
          <div>
            <h3 className="font-bold text-slate-900 text-sm group-hover:text-emerald-700 transition">
              Field Tasks
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Assign tasks and review farmer submissions
            </p>
          </div>
          <ArrowRight
            size={18}
            className="text-slate-400 group-hover:text-emerald-600 transition"
          />
        </Link>

        <Link
          to={`/${portal}/vet-requests`}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-emerald-300 hover:shadow-md transition flex items-center justify-between group"
        >
          <div>
            <h3 className="font-bold text-slate-900 text-sm group-hover:text-emerald-700 transition">
              Vet Visit Requests
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Approve veterinary doctor visit schedules
            </p>
          </div>
          <ArrowRight
            size={18}
            className="text-slate-400 group-hover:text-emerald-600 transition"
          />
        </Link>
      </div>
    </div>
  )
}
