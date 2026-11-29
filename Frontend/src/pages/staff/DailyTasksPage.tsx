import React, { useState, useEffect } from "react"
import { ClipboardCheck, Plus, X } from "lucide-react"
import { operationsApi } from "../../lib/operationsApi"
import { useAnnounce } from "../../lib/announce"

type Row = Record<string, any>

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm shadow-xs transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-100"

function formValue(form: HTMLFormElement, name: string): string {
  const el = form.elements.namedItem(
    name,
  ) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null
  return el ? el.value : ""
}

export function DailyTasksPage({ portal = "sector" }: { portal?: string }) {
  const [tasks, setTasks] = useState<Row[]>([])
  const [farmers, setFarmers] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [taskStatus, setTaskStatus] = useState("all")
  const [enterpriseFilter, setEnterpriseFilter] = useState("")
  const { announce } = useAnnounce()

  const loadData = async () => {
    setLoading(true)
    try {
      const r = await operationsApi<{ data: Row }>("/dashboard")
      setTasks(r.data?.tasks || [])
      setFarmers(r.data?.farmers || [])
    } catch (e: any) {
      announce(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const visibleTasks = tasks.filter(
    (t) =>
      (taskStatus === "all" || t.status === taskStatus) &&
      (!enterpriseFilter ||
        String(t.enterprise || "")
          .toLowerCase()
          .includes(enterpriseFilter.toLowerCase())),
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <ClipboardCheck className="text-emerald-600" size={26} />
            Daily Field Tasks
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Assign field tasks to farmers, review submissions, and provide
            guidance.
          </p>
        </div>

        {portal === "sector" && (
          <button
            onClick={() => setShowTaskForm(!showTaskForm)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-emerald-800 transition min-h-[44px]"
          >
            <Plus size={18} />
            <span>Assign New Task</span>
          </button>
        )}
      </div>

      {/* Task Creation Form Modal/Card */}
      {showTaskForm && portal === "sector" && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-6 shadow-sm animate-in fade-in duration-150">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <ClipboardCheck size={20} className="text-emerald-700" />
              Assign Field Task to Farmer
            </h3>
            <button
              onClick={() => setShowTaskForm(false)}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <X size={18} />
            </button>
          </div>

          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault()
              const f = e.currentTarget
              try {
                await operationsApi("/tasks", "POST", {
                  farmerId: formValue(f, "farmerId"),
                  title: formValue(f, "title"),
                  enterprise: formValue(f, "enterprise"),
                  instructions: formValue(f, "instructions"),
                  dueAt: formValue(f, "dueAt"),
                })
                f.reset()
                setShowTaskForm(false)
                await loadData()
                announce("Task assigned successfully.")
              } catch (error: any) {
                announce(error.message || "Could not assign task.")
              }
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-slate-700">
                Assign to Farmer
                <select
                  name="farmerId"
                  required
                  className={`${inputClass} mt-1`}
                >
                  <option value="">Choose farmer…</option>
                  {farmers.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.fullName} ({f.sector})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-slate-700">
                Task Title
                <input
                  name="title"
                  required
                  className={`${inputClass} mt-1`}
                  placeholder="e.g. Inspect Maize Plot #1"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700">
                Crop / Livestock
                <input
                  name="enterprise"
                  className={`${inputClass} mt-1`}
                  placeholder="e.g. Maize, Cattle"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700">
                Due Date
                <input
                  name="dueAt"
                  type="date"
                  className={`${inputClass} mt-1`}
                />
              </label>
            </div>

            <label className="block text-xs font-semibold text-slate-700">
              Instructions
              <input
                name="instructions"
                className={`${inputClass} mt-1`}
                placeholder="Specific steps or instructions for the farmer…"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowTaskForm(false)}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition min-h-[44px]"
              >
                Assign Task
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-2">
        <select
          className={inputClass}
          value={taskStatus}
          onChange={(e) => setTaskStatus(e.target.value)}
        >
          <option value="all">All task statuses</option>
          <option value="assigned">Assigned</option>
          <option value="submitted">Submitted</option>
          <option value="approved">Approved</option>
          <option value="returned">Returned</option>
        </select>
        <input
          className={inputClass}
          value={enterpriseFilter}
          onChange={(e) => setEnterpriseFilter(e.target.value)}
          placeholder="Filter crop or livestock…"
        />
      </div>

      {/* Task List */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center justify-between">
          <span>Field Tasks ({visibleTasks.length})</span>
          <span className="size-2 rounded-full bg-emerald-500" />
        </h2>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Loading tasks…
          </div>
        ) : visibleTasks.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No field tasks found.
          </div>
        ) : (
          <div className="space-y-3">
            {visibleTasks.map((t) => (
              <div
                key={t._id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b className="text-slate-900 font-bold text-sm sm:text-base">
                    {t.title}
                  </b>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      t.status === "approved"
                        ? "bg-emerald-100 text-emerald-800"
                        : t.status === "returned"
                          ? "bg-amber-100 text-amber-800"
                          : t.status === "submitted"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {t.status}
                  </span>
                </div>

                <p className="text-xs text-slate-600">
                  Farmer:{" "}
                  <span className="font-semibold text-slate-900">
                    {t.farmerId?.fullName || "Unassigned"}
                  </span>{" "}
                  · Enterprise:{" "}
                  <span className="font-semibold text-emerald-700">
                    {t.enterprise || "General"}
                  </span>{" "}
                  · Due:{" "}
                  {t.dueAt ? new Date(t.dueAt).toLocaleDateString() : "No date"}
                </p>

                {t.completionNote && (
                  <p className="text-xs bg-white p-2.5 rounded-lg border border-slate-200 text-slate-700">
                    <b>Farmer Submission:</b> {t.completionNote}
                  </p>
                )}

                {t.status === "submitted" && portal === "sector" && (
                  <div className="mt-3 flex flex-wrap gap-2 pt-2 border-t border-slate-200/60">
                    <button
                      className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition min-h-[44px]"
                      onClick={async () => {
                        await operationsApi(`/tasks/${t._id}/review`, "PATCH", {
                          decision: "approved",
                        })
                        await loadData()
                        announce("Task approved.")
                      }}
                    >
                      Approve Work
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
