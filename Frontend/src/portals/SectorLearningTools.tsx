import { useEffect, useState, useMemo, type FormEvent } from "react"
import { learningApi } from "../lib/learningApi"
import {
  BookOpen,
  ClipboardCheck,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Award,
  Send,
  Sparkles,
  Layers,
  FileText,
  UserCheck,
  RefreshCw,
  Trash2,
  ChevronRight,
  HelpCircle,
} from "lucide-react"

type Row = {
  _id: string
  title?: string
  text?: string
  status: string
  assignmentId?: string
  maxScore?: number
  farmerName?: string
  submittedAt?: string
}

type AttemptRow = {
  id: string
  examId: string
  examTitle: string
  status: string
  farmerId?: string
  farmerName?: string
  province?: string
  district?: string
  sector?: string
  score?: number
  percentage?: number
  marksEarned?: number
  totalMarks?: number
  stage?: string
  stagePercentage?: number
  stagePassed?: boolean
  autoSubmitted?: boolean
  submittedAt?: string
}

type ExamRow = {
  _id: string
  title: string
  resultsReleased?: boolean
  status: string
  stage?: string
  questionCount?: number
  reviewNote?: string
}
type ExamTemplate = { id: string; title: string; description?: string; questions: Array<Record<string, unknown>> }
type StudySource = {
  id: string
  title: string
  subject?: string
  status: string
  indicativeContents?: Array<{ title: string; notes?: Array<{ title: string; content: string }> }>
}

type QuizQuestion = {
  prompt: string
  options: string[]
  answerKey: string
  marks: number
}

const input =
  "mt-1 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100 transition"

export function SectorLearningTools({
  announce,
  role = "sector",
}: {
  announce: (message: string) => void
  role?: "sector" | "district" | "province" | "rab"
}) {
  const [activeTab, setActiveTab] =
    useState<"courses" | "quizzes" | "marking" | "exams">(role === "sector" ? "exams" : "quizzes")

  // Course builder state
  const [title, setTitle] = useState("")
  const [code, setCode] = useState("")
  const [enterprise, setEnterprise] = useState("")
  const [lessonTitle, setLessonTitle] = useState("")
  const [lessonContent, setLessonContent] = useState("")
  const [courseId, setCourseId] = useState("")

  // Quiz builder state
  const [examTitle, setExamTitle] = useState("")
  const [notes, setNotes] = useState("")
  const [studySources, setStudySources] = useState<StudySource[]>([])
  const [selectedStudySource, setSelectedStudySource] = useState("")
  const [templates, setTemplates] = useState<ExamTemplate[]>([])
  const [selectedTemplates, setSelectedTemplates] = useState<string[]>([])
  const [createdExamIds, setCreatedExamIds] = useState<string[]>([])
  const [durationMinutes, setDurationMinutes] = useState("30")
  const [releaseAt, setReleaseAt] = useState("")
  const [expiryAt, setExpiryAt] = useState("")
  const [retakesEnabled, setRetakesEnabled] = useState(false)
  const [maxAttempts, setMaxAttempts] = useState("2")
  const [retakeWaitHours, setRetakeWaitHours] = useState("0")

  // Search & Filters for Marking Desk
  const [farmerSearch, setFarmerSearch] = useState("")
  const [markingFilter, setMarkingFilter] =
    useState<"all" | "submitted" | "graded">("submitted")

  // Submissions state
  const [rows, setRows] = useState<Row[]>([])
  const [score, setScore] = useState<Record<string, string>>({})
  const [feedback, setFeedback] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [attempts, setAttempts] = useState<AttemptRow[]>([])
  const [exams, setExams] = useState<ExamRow[]>([])
  const [attemptScores, setAttemptScores] = useState<Record<string, string>>({})

  const refresh = async () => {
    try {
      const [submissions, examAttempts, examList] = await Promise.all([
        learningApi<{ data: Row[] }>("/submissions"),
        learningApi<{ data: AttemptRow[] }>("/attempts"),
        learningApi<{ data: ExamRow[] }>("/exams"),
      ])
      setRows(submissions.data || [])
      setAttempts(examAttempts.data || [])
      setExams(examList.data || [])
      setError("")
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load submissions.")
    }
  }

  useEffect(() => {
    void refresh()
  }, [])

  useEffect(() => {
    if (role !== "district" && role !== "province") return
    let active = true
    void learningApi<{ data: StudySource[] }>("/study-materials")
      .then((result) => {
        if (active) setStudySources((result.data || []).filter((item) => item.status === "published"))
      })
      .catch((error) => {
        if (active) setError(error instanceof Error ? error.message : "Study notes could not be loaded.")
      })
    return () => { active = false }
  }, [role])

  const createCourse = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    try {
      const result = await learningApi<{ data: { _id: string } }>(
        "/courses",
        "POST",
        {
          title,
          code,
          enterpriseIds: [enterprise],
          lessons: [{ title: lessonTitle, content: lessonContent, order: 1 }],
        },
      )
      setCourseId(result.data._id)
      announce("Course draft saved! Submit it for RAB review when complete.")
    } catch (e) {
      announce(e instanceof Error ? e.message : "Course draft failed.")
    } finally {
      setBusy(false)
    }
  }

  const submitCourse = async () => {
    if (!courseId) return
    try {
      await learningApi(`/courses/${courseId}/submit-review`, "POST", {})
      setCourseId("")
      announce("Course sent to RAB for national review & publication.")
    } catch (e) {
      announce(e instanceof Error ? e.message : "Course review request failed.")
    }
  }

  const createExam = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    try {
      const result = await learningApi<{ data: { templates: ExamTemplate[] } }>(
        "/exams/generate-templates",
        "POST",
        { title: examTitle.trim(), notes: notes.trim() },
      )
      setTemplates(result.data.templates || [])
      setSelectedTemplates((result.data.templates || []).map((item) => item.id))
      setCreatedExamIds([])
      announce("Five question templates generated. Review and select the templates you want to use.")
    } catch (e) {
      announce(e instanceof Error ? e.message : "AI question generation failed.")
    } finally {
      setBusy(false)
    }
  }

  const saveSelectedExams = async () => {
    const chosen = templates.filter((item) => selectedTemplates.includes(item.id))
    if (!examTitle.trim() || !chosen.length) {
      announce("Enter an exam title and select at least one template.")
      return
    }
    setBusy(true)
    const saved: string[] = []
    const examPoolId = crypto.randomUUID()
    try {
      for (const template of chosen) {
        const result = await learningApi<{ data: { id?: string; _id?: string } }>(
          "/exams",
          "POST",
          {
            title: examTitle.trim(),
            examPoolId,
            examPoolTitle: examTitle.trim(),
            sourceOutcomeId: selectedStudySource || undefined,
            sourceOutcomeTitle: studySources.find((item) => item.id === selectedStudySource)?.title || undefined,
            templateTitle: template.title,
            randomSelectionCount: 1,
            type: "module_test",
            status: "draft",
            timeLimitMinutes: Math.max(1, Number(durationMinutes) || 30),
            releaseAt: releaseAt ? new Date(releaseAt).toISOString() : null,
            expiryAt: expiryAt ? new Date(expiryAt).toISOString() : null,
            passMark: 70,
            shuffleQuestions: true,
            shuffleOptions: true,
            retakePolicy: {
              enabled: retakesEnabled,
              maxAttempts: retakesEnabled ? Math.max(2, Number(maxAttempts) || 2) : 1,
              waitHours: Math.max(0, Number(retakeWaitHours) || 0),
              scoring: "best",
            },
            questions: template.questions,
          },
        )
        const id = result.data.id || result.data._id
        if (id) saved.push(id)
      }
      setCreatedExamIds(saved)
      announce(`${saved.length} examination template(s) saved as ${role === "rab" ? "published" : "draft"}.`)
      await refresh()
    } catch (e) {
      setCreatedExamIds(saved)
      announce(e instanceof Error ? e.message : "Some examination templates could not be saved.")
    } finally {
      setBusy(false)
    }
  }

  const submitExam = async () => {
    if (!createdExamIds.length) return
    if (role === "rab") {
      announce("RAB-stage examinations are published immediately after creation.")
      return
    }
    try {
      for (const id of createdExamIds) await learningApi(`/exams/${id}/submit-review`, "POST", {})
      setCreatedExamIds([])
      announce("Examinations submitted to RAB for review.")
      await refresh()
    } catch (e) {
      announce(e instanceof Error ? e.message : "Examination review request failed.")
    }
  }

  const grade = async (row: Row) => {
    const maxScore = Number(row.maxScore) || 100
    const value = Number(score[row._id])
    try {
      await learningApi(`/submissions/${row._id}/grade`, "PATCH", {
        score: value,
        maxScore,
        feedback: feedback[row._id] || "",
      })
      announce("Score and farmer feedback saved successfully.")
      await refresh()
    } catch (e) {
      announce(e instanceof Error ? e.message : "Mark could not be saved.")
    }
  }

  const gradeAttempt = async (attempt: AttemptRow) => {
    try {
      await learningApi(`/attempts/${attempt.id}/grade`, "PATCH", {
        score: Number(attemptScores[attempt.id]),
      })
      announce("Exam attempt mark saved.")
      await refresh()
    } catch (e) {
      announce(e instanceof Error ? e.message : "Exam mark could not be saved.")
    }
  }

  const releaseResults = async (exam: ExamRow) => {
    try {
      await learningApi(`/exams/${exam._id}/release-results`, "POST", {})
      announce(`Exam results for "${exam.title}" released to all farmers!`)
      await refresh()
    } catch (e) {
      announce(
        e instanceof Error ? e.message : "Results could not be released.",
      )
    }
  }

  // Filtered Farmer Submissions
  const filteredSubmissions = useMemo(() => {
    return rows.filter((row) => {
      const matchesSearch = (row.farmerName || row.text || "")
        .toLowerCase()
        .includes(farmerSearch.toLowerCase())
      const matchesStatus =
        markingFilter === "all" || row.status === markingFilter
      return matchesSearch && matchesStatus
    })
  }, [rows, farmerSearch, markingFilter])

  const pendingSubmissionsCount = rows.filter(
    (r) => r.status === "submitted",
  ).length
  const pendingAttemptsCount = attempts.filter(
    (a) => a.status === "submitted",
  ).length

  return (
    <div className="mt-6 space-y-6 font-sans">
      {/* Sector Learning Desk Header */}
      <div className="rounded-3xl border border-emerald-200 bg-emerald-900 p-6 text-white shadow-xl sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="grid size-9 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20">
                <BookOpen size={20} className="text-emerald-300" />
              </span>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-200">
                {role.toUpperCase()} Operations · Learning & Examination Desk
              </p>
            </div>
            <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
              {role.toUpperCase()} Learning & Assessment Portal
            </h1>
            <p className="mt-1 text-sm text-emerald-100/80">
              {role === "sector" ? "View automatically marked examination results for farmers in your sector and manage local learning activities." : "Prepare stage examinations from approved study notes, review AI-generated questions and monitor candidate results."}
            </p>
          </div>

          <button
            onClick={() => void refresh()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/20"
          >
            <RefreshCw size={16} /> Refresh Desk
          </button>
        </div>

        {/* Sector KPI Summary */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/15 pt-5 sm:grid-cols-4">
          <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
            <p className="text-xl font-black">{pendingSubmissionsCount}</p>
            <p className="text-xs text-emerald-200">Submissions To Mark</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
            <p className="text-xl font-black">{pendingAttemptsCount}</p>
            <p className="text-xs text-emerald-200">Exam Attempts To Grade</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
            <p className="text-xl font-black">
              {
                exams.filter((e) => e.status === "published").length
              }
            </p>
            <p className="text-xs text-emerald-200">Published Exams</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
            <p className="text-xl font-black">{rows.length}</p>
            <p className="text-xs text-emerald-200">Total Farmer Submissions</p>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-900"
        >
          ⚠️ {error}
        </div>
      )}

      {/* Navigation Workspace Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[
          ...(role === "sector" ? [
            { id: "marking", label: "Farmer Marking Desk", icon: UserCheck, count: pendingSubmissionsCount },
          ] : []),
          ...(role === "sector" ? [] : [
            { id: "quizzes", label: "Exams", icon: ClipboardCheck },
          ]),
          { id: "exams", label: role === "sector" ? "Sector Farmer Exam Results" : "Exam Results", icon: Award, count: pendingAttemptsCount },
        ].map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 rounded-2xl px-5 py-3 text-xs font-bold transition ${
                activeTab === tab.id
                  ? "bg-emerald-700 text-white shadow-md"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-emerald-50 hover:text-emerald-900"
              }`}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] ${
                    activeTab === tab.id
                      ? "bg-emerald-900 text-white"
                      : "bg-rose-500 text-white font-bold"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* TAB 1: Course & Lesson Builder */}
      {activeTab === "courses" && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm animate-in fade-in duration-150">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <BookOpen size={20} className="text-emerald-700" />
                <span>Agricultural Course & Lesson Authoring</span>
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Draft sector-specific courses (e.g. Maize Pests, Soil Nutrition,
                Dairy Management). Saved drafts are submitted to RAB for
                national verification.
              </p>
            </div>
          </div>

          <form onSubmit={createCourse} className="mt-6 space-y-4 max-w-3xl">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-bold text-slate-700">
                Course Title
                <input
                  required
                  className={input}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Modern Maize Disease Prevention"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700">
                Course Code
                <input
                  required
                  className={input}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g. MAIZE-101"
                />
              </label>
            </div>

            <label className="block text-xs font-bold text-slate-700">
              Crop / Livestock Type (Enterprise)
              <input
                required
                className={input}
                value={enterprise}
                onChange={(e) => setEnterprise(e.target.value)}
                placeholder="e.g. Maize, Dairy Cattle, Irish Potatoes"
              />
            </label>

            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4 space-y-3">
              <h3 className="text-xs font-bold text-emerald-950 uppercase tracking-wider">
                Lesson Module #1
              </h3>
              <label className="block text-xs font-bold text-slate-700">
                Lesson Title
                <input
                  required
                  className={input}
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="e.g. Identifying Fall Armyworm Symptoms"
                />
              </label>
              <label className="block text-xs font-bold text-slate-700">
                Lesson Content & Technical Steps
                <textarea
                  required
                  rows={5}
                  className={input}
                  value={lessonContent}
                  onChange={(e) => setLessonContent(e.target.value)}
                  placeholder="Write clear, step-by-step instructions for farmers in your sector…"
                />
              </label>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                disabled={busy}
                type="submit"
                className="rounded-xl bg-emerald-700 px-5 py-3 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50 shadow-md transition"
              >
                Save Course Draft
              </button>

              {courseId && (
                <button
                  type="button"
                  onClick={() => void submitCourse()}
                  className="rounded-xl border border-emerald-700 bg-emerald-50 px-5 py-3 text-xs font-bold text-emerald-900 hover:bg-emerald-100 transition"
                >
                  Submit to RAB for Review & Publication
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      {/* AI examination authoring for District, Province and RAB */}
      {activeTab === "quizzes" && role !== "sector" && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><Sparkles size={20} className="text-violet-700" /> AI examination template builder</h2>
            <p className="mt-1 text-xs text-slate-500">Paste the approved study notes. AHub AI prepares five different question templates; review and select one, several or all before saving.</p>
            <p className="mt-2 text-xs font-bold text-emerald-800">Stage: {role.toUpperCase()} · Passing threshold: 70%</p>
          </div>
          <form onSubmit={createExam} className="mt-5 max-w-4xl space-y-4">
            <label className="block text-xs font-bold text-slate-700">Examination title
              <input required className={input} value={examTitle} onChange={(e) => setExamTitle(e.target.value)} placeholder="e.g. District Crop Production Assessment" />
            </label>
            <label className="block text-xs font-bold text-slate-700">Use an existing learning outcome
              <select className={input} value={selectedStudySource} onChange={(e) => {
                const id = e.target.value
                setSelectedStudySource(id)
                const source = studySources.find((item) => item.id === id)
                if (!source) { setNotes(""); return }
                const text = (source.indicativeContents || []).flatMap((folder) =>
                  (folder.notes || []).map((note) => `[${folder.title}] ${note.title}\n${note.content}`),
                ).join("\n\n")
                setNotes(text)
                if (!examTitle.trim()) setExamTitle(source.title)
              }}>
                <option value="">Choose notes to use for this examination…</option>
                {studySources.map((source) => <option key={source.id} value={source.id}>{source.title} · {source.subject || "General"} · {source.status}</option>)}
              </select>
              <span className="mt-1 block font-normal text-slate-500">Only published notes are available for examination authoring. If you edit the text below, the exam will be treated as manually authored rather than linked to the published folder.</span>
            </label>
            <label className="block text-xs font-bold text-slate-700">Study notes for AI
              <textarea required minLength={80} rows={8} className={input} value={notes} onChange={(e) => { setNotes(e.target.value); if (selectedStudySource) setSelectedStudySource("") }} placeholder="Select published notes above or paste the exact study material. AI will create questions only from this text." />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-bold text-slate-700">Duration (minutes)
                <input type="number" min="1" max="300" required className={input} value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} />
              </label>
              <label className="block text-xs font-bold text-slate-700">Retake waiting period (hours)
                <input type="number" min="0" max="8760" className={input} value={retakeWaitHours} onChange={(e) => setRetakeWaitHours(e.target.value)} disabled={!retakesEnabled} />
              </label>
              <label className="block text-xs font-bold text-slate-700">Release date and time
                <input type="datetime-local" className={input} value={releaseAt} onChange={(e) => setReleaseAt(e.target.value)} />
              </label>
              <label className="block text-xs font-bold text-slate-700">Expiry date and time
                <input type="datetime-local" className={input} value={expiryAt} onChange={(e) => setExpiryAt(e.target.value)} />
              </label>
            </div>
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs font-semibold text-slate-700">
              <input type="checkbox" checked={retakesEnabled} onChange={(e) => setRetakesEnabled(e.target.checked)} />
              Allow retakes
            </label>
            {retakesEnabled && <label className="block max-w-sm text-xs font-bold text-slate-700">Maximum total attempts
              <input type="number" min="2" max="20" className={input} value={maxAttempts} onChange={(e) => setMaxAttempts(e.target.value)} />
            </label>}
            <button disabled={busy || notes.trim().length < 80} type="submit" className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-xs font-bold text-white shadow-sm hover:bg-violet-800 disabled:opacity-50">
              <Sparkles size={16} /> {busy ? "Generating templates…" : "Generate five question templates"}
            </button>
          </form>
          {templates.length > 0 && (
            <div className="mt-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">Review and select templates</h3>
                <button type="button" className="text-xs font-bold text-emerald-800 underline" onClick={() => setSelectedTemplates(selectedTemplates.length === templates.length ? [] : templates.map((item) => item.id))}>{selectedTemplates.length === templates.length ? "Clear selection" : "Select all five"}</button>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {templates.map((template) => (
                  <label key={template.id} className={`cursor-pointer rounded-2xl border p-4 transition ${selectedTemplates.includes(template.id) ? "border-emerald-500 bg-emerald-50" : "border-slate-200 bg-white"}`}>
                    <span className="flex items-start gap-3">
                      <input type="checkbox" checked={selectedTemplates.includes(template.id)} onChange={(e) => setSelectedTemplates((current) => e.target.checked ? [...current, template.id] : current.filter((id) => id !== template.id))} />
                      <span className="min-w-0">
                        <b className="block text-sm text-slate-900">{template.title}</b>
                        <span className="mt-1 block text-xs text-slate-500">{template.description || "AI-generated question set from the supplied notes."}</span>
                        <span className="mt-2 block text-xs font-semibold text-emerald-800">{template.questions.length} questions · {template.questions.reduce((sum, q) => sum + (Number(q.marks) || 1), 0)} marks</span>
                        <span className="mt-2 block text-xs text-slate-600">{template.questions.slice(0, 2).map((q) => String(q.prompt || "")).join(" · ")}</span>
                      </span>
                    </span>
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                <button type="button" disabled={busy || !selectedTemplates.length} onClick={() => void saveSelectedExams()} className="rounded-xl bg-emerald-700 px-5 py-3 text-xs font-bold text-white disabled:opacity-50">{busy ? "Saving…" : `Save ${selectedTemplates.length} selected exam(s)`}</button>
                {createdExamIds.length > 0 && role !== "rab" && <button type="button" onClick={() => void submitExam()} className="rounded-xl border border-emerald-700 bg-emerald-50 px-5 py-3 text-xs font-bold text-emerald-900">Submit saved exams to RAB review</button>}
                {createdExamIds.length > 0 && role === "rab" && <span className="text-xs font-semibold text-emerald-800">Published to the RAB stage.</span>}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Farmer Marking Desk */}
      {activeTab === "marking" && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm animate-in fade-in duration-150">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <UserCheck size={20} className="text-emerald-700" />
                <span>Farmer Practical Submissions Desk</span>
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Review submitted practice reports and assigned field homework
                from farmers in your sector.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-3 text-slate-400"
                />
                <input
                  type="search"
                  placeholder="Search farmer name or text…"
                  value={farmerSearch}
                  onChange={(e) => setFarmerSearch(e.target.value)}
                  className="w-56 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <select
                value={markingFilter}
                onChange={(e) => setMarkingFilter(e.target.value as any)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 focus:border-emerald-500 focus:outline-none"
              >
                <option value="submitted">
                  Awaiting Marking ({pendingSubmissionsCount})
                </option>
                <option value="graded">Graded Work</option>
                <option value="all">All Submissions</option>
              </select>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {filteredSubmissions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-slate-500 text-xs">
                No farmer work found matching your current filter.
              </div>
            ) : (
              filteredSubmissions.map((row) => (
                <article
                  key={row._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-emerald-200 hover:shadow-md transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="rounded-lg bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                        {row.assignmentId
                          ? "Assigned Homework"
                          : "Practice Report"}
                      </span>
                      <h4 className="mt-1 text-sm font-bold text-slate-900">
                        {row.farmerName || "Farmer Submission"}
                      </h4>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                        row.status === "graded"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {row.status}
                    </span>
                  </div>

                  <p className="mt-3 text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed whitespace-pre-wrap">
                    {row.text || "No text attachment provided."}
                  </p>

                  <div className="mt-4 grid gap-3 sm:grid-cols-[140px_1fr_auto] items-end border-t border-slate-100 pt-3">
                    <label className="block text-[11px] font-bold text-slate-700">
                      Score (out of {row.maxScore || 100})
                      <input
                        type="number"
                        min="0"
                        max={row.maxScore || 100}
                        className={input}
                        value={score[row._id] ?? ""}
                        onChange={(e) =>
                          setScore((current) => ({
                            ...current,
                            [row._id]: e.target.value,
                          }))
                        }
                        placeholder="Enter score"
                      />
                    </label>

                    <label className="block text-[11px] font-bold text-slate-700">
                      Feedback for Farmer
                      <input
                        className={input}
                        value={feedback[row._id] ?? ""}
                        onChange={(e) =>
                          setFeedback((current) => ({
                            ...current,
                            [row._id]: e.target.value,
                          }))
                        }
                        placeholder="Add constructive notes on crop technique…"
                      />
                    </label>

                    <button
                      onClick={() => void grade(row)}
                      className="rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-xs"
                    >
                      Save Mark & Feedback
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      )}

      {/* Automatically marked exam results, scoped by authenticated officer region */}
      {activeTab === "exams" && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><Award size={20} className="text-amber-700" /> Examination results and stage progress</h2>
              <p className="mt-1 text-xs text-slate-500">{role === "sector" ? "Only farmers registered in your sector are shown." : role === "district" ? "Results are limited to farmers in your district." : role === "province" ? "Results are limited to farmers in your province." : "National examination results across all regions."} Objective answers are marked automatically by the AHub Worker.</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">{attempts.filter((item) => item.status === "graded").length} marked attempts</span>
          </div>
          <div className="mt-4 space-y-2">
            {attempts.filter((item) => item.status === "graded").map((attempt) => (
              <article key={attempt.id} className="grid gap-2 rounded-2xl border border-slate-100 p-4 sm:grid-cols-[1.2fr_1fr_auto] sm:items-center">
                <div>
                  <b className="text-sm text-slate-900">{attempt.farmerName || "Farmer"}</b>
                  <p className="text-xs text-slate-500">{attempt.examTitle} · {String(attempt.stage || "district").toUpperCase()} stage</p>
                  <p className="text-xs text-slate-500">{[attempt.sector, attempt.district, attempt.province].filter(Boolean).join(" · ")}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-600">{attempt.marksEarned ?? "—"} / {attempt.totalMarks ?? "—"} marks · {attempt.submittedAt ? new Date(attempt.submittedAt).toLocaleString() : "Submitted"}</p>
                  {attempt.stagePercentage !== undefined && <p className="mt-1 text-xs text-slate-500">Cumulative stage: {Number(attempt.stagePercentage).toFixed(1)}%</p>}
                </div>
                <div className="text-left sm:text-right">
                  <b className="text-sm text-emerald-800">{Number(attempt.percentage ?? attempt.score ?? 0).toFixed(1)}%</b>
                  <p className="text-xs font-semibold">{Number(attempt.percentage ?? attempt.score ?? 0) >= 70 ? "Passed" : "Not passed"}{attempt.autoSubmitted ? " · Auto-submitted" : ""}</p>
                </div>
              </article>
            ))}
            {!attempts.some((item) => item.status === "graded") && <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">No marked examination results are available in this region yet.</p>}
          </div>
          {role !== "sector" && exams.length > 0 && (
            <div className="mt-6 border-t border-slate-100 pt-4">
              <h3 className="text-sm font-bold text-slate-900">Examinations managed at this stage</h3>
              <div className="mt-2 space-y-2">
                {exams.map((exam) => (
                  <div key={exam._id} className="rounded-xl bg-slate-50 p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800">{exam.title}</span>
                      <span className="text-slate-500">{String(exam.stage || role).toUpperCase()} · {exam.questionCount || 0} questions · {exam.status}</span>
                    </div>
                    {exam.reviewNote && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-amber-900">RAB feedback: {exam.reviewNote}</p>}
                    {exam.status === "draft" && role !== "rab" && (
                      <button type="button" className="mt-2 rounded-lg bg-emerald-700 px-3 py-2 font-bold text-white" onClick={async () => {
                        try {
                          await learningApi(`/exams/${exam._id}/submit-review`, "POST", {})
                          announce("Examination resubmitted to RAB for review.")
                          await refresh()
                        } catch (error) { announce(error instanceof Error ? error.message : "Could not submit examination for review.") }
                      }}>Submit to RAB review</button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

    </div>
  )
}
