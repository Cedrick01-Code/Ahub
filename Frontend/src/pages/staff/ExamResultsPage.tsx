import React, { useState, useEffect } from "react"
import { GraduationCap, Award } from "lucide-react"
import { operationsApi } from "../../lib/operationsApi"
import { useAnnounce } from "../../lib/announce"

type Row = Record<string, any>

export function ExamResultsPage() {
  const [results, setResults] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const { announce } = useAnnounce()

  useEffect(() => {
    setLoading(true)
    operationsApi<{ data: Row }>("/dashboard")
      .then((r) => setResults(r.data?.examResults || []))
      .catch((e) => announce(e.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <GraduationCap className="text-emerald-600" size={26} />
            Farmer Course Exam Results
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Regional audit of agricultural course completions and quiz scores.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center justify-between">
          <span>Recorded Exam Scores ({results.length})</span>
          <Award size={18} className="text-emerald-600" />
        </h2>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Loading exam results…
          </div>
        ) : results.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No course exam results recorded yet.
          </div>
        ) : (
          <div className="space-y-3">
            {results.map((r, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/60 p-4"
              >
                <div>
                  <b className="text-slate-900 font-bold text-sm sm:text-base">
                    {r.examTitle || r.courseTitle || "Course Exam"}
                  </b>
                  <p className="text-xs text-slate-500">
                    Farmer:{" "}
                    <span className="font-semibold text-slate-800">
                      {r.farmerName || "Farmer"}
                    </span>
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-black ${
                    (r.score || 0) >= 70
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  Score: {r.score || 0}%
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
