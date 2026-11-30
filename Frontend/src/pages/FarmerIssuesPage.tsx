import React, { useState, useEffect, useMemo } from "react"
import { operationsApi } from "../lib/operationsApi"
import { FullPageLayout } from "../components/FullPageLayout"
import {
  Search,
  Plus,
  AlertTriangle,
  Eye,
  Edit,
  Flag,
  MapPin,
  Image,
  Video,
  Calendar,
  Clock,
  User,
  Shield,
  Loader2,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  X,
  MessageSquare,
  Archive,
  CheckCircle2,
  MoreVertical,
  Star,
  Package,
} from "lucide-react"

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-sm transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-100"
const card =
  "portal-panel rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:border-emerald-200 hover:shadow-md sm:p-6"

const CATEGORIES = [
  "crop",
  "livestock",
  "disease",
  "pests",
  "weather",
  "equipment",
  "irrigation",
  "soil",
  "other",
]
const URGENCIES = ["low", "medium", "high", "critical"]
const STATUS_COLORS: Record<string, string> = {
  submitted: "bg-blue-100 text-blue-800",
  under_review: "bg-indigo-100 text-indigo-800",
  assigned: "bg-purple-100 text-purple-800",
  investigation: "bg-amber-100 text-amber-800",
  assistance_provided: "bg-emerald-100 text-emerald-800",
  resolved: "bg-emerald-100 text-emerald-800",
  closed: "bg-slate-100 text-slate-700",
}
const STATUS_LABELS: Record<string, string> = {
  submitted: "Submitted",
  under_review: "Under Review",
  assigned: "Assigned",
  investigation: "Investigation",
  assistance_provided: "Assistance Provided",
  resolved: "Resolved",
  closed: "Closed",
}

function formatDate(dateString: string | Date | null | undefined) {
  if (!dateString) return "—"
  return new Date(dateString).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export function FarmerIssuesPage() {
  const [issues, setIssues] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [urgencyFilter, setUrgencyFilter] = useState("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedIssue, setSelectedIssue] = useState<any | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [formData, setFormData] = useState({
    title: "",
    category: "",
    subcategory: "",
    affectedPlotId: "",
    cropAnimal: "",
    description: "",
    dateObserved: new Date().toISOString().slice(0, 16),
    urgency: "medium",
    contactPreference: "any",
    location: { sector: "", cell: "", village: "" },
  })
  const [mediaFiles, setMediaFiles] = useState<File[]>([])

  const fetchIssues = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        ...(categoryFilter && { category: categoryFilter }),
        ...(statusFilter && { status: statusFilter }),
        ...(urgencyFilter && { urgency: urgencyFilter }),
      })
      const result = await operationsApi<{ data: { items: any[]; total: number; pages: number } }>(`/issues?${params}`)
      setIssues(result.data?.items || [])
      setTotalPages(result.data?.pages || 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load issues")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchIssues()
  }, [page, categoryFilter, statusFilter, urgencyFilter])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (
      !formData.title.trim() ||
      !formData.category ||
      !formData.description.trim() ||
      !formData.dateObserved ||
      !formData.urgency
    )
      return
    try {
      const form = new FormData()
      Object.entries(formData).forEach(([k, v]) =>
        form.append(k, typeof v === "object" ? JSON.stringify(v) : String(v)),
      )
      mediaFiles.forEach((f) => form.append("media", f))
      await operationsApi("/issues", "POST", form, true)
      setShowCreate(false)
      setFormData({
        title: "",
        category: "",
        subcategory: "",
        affectedPlotId: "",
        cropAnimal: "",
        description: "",
        dateObserved: new Date().toISOString().slice(0, 16),
        urgency: "medium",
        contactPreference: "any",
        location: { sector: "", cell: "", village: "" },
      })
      setMediaFiles([])
      fetchIssues()
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to submit issue")
    }
  }

  const filteredIssues = useMemo(() => {
    if (!search) return issues
    const q = search.toLowerCase()
    return issues.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q),
    )
  }, [issues, search])

  return (
    <FullPageLayout
      title="Report Issues"
      subtitle="Report agricultural problems and track their resolution"
      activeHref="/farmer/issues"
    >
      <div className="space-y-6">
        {/* Header Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              My Reported Issues
            </h2>
            <p className="text-sm text-slate-500">
              Track status and responses from agricultural officers
            </p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-xs"
          >
            <Plus size={16} /> Report New Issue
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 bg-white border border-slate-200 rounded-2xl p-3 sm:p-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="search"
              placeholder="Search issues..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className={input + " pl-10"}
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value)
              setPage(1)
            }}
            className={input + " w-full sm:w-auto min-w-0 sm:min-w-[140px]"}
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
            className={input + " w-auto min-w-[160px]"}
          >
            <option value="">All Status</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select
            value={urgencyFilter}
            onChange={(e) => {
              setUrgencyFilter(e.target.value)
              setPage(1)
            }}
            className={input + " w-full sm:w-auto min-w-0 sm:min-w-[130px]"}
          >
            <option value="">All Urgency</option>
            {URGENCIES.map((u) => (
              <option key={u} value={u}>
                {u.charAt(0).toUpperCase() + u.slice(1)}
              </option>
            ))}
          </select>
        </div>

        {/* Issues List */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="animate-pulse rounded-xl border border-slate-200 p-5"
              >
                <div className="h-5 bg-slate-200 rounded w-3/4 mb-3" />
                <div className="h-4 bg-slate-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : filteredIssues.length === 0 ? (
          <div className="text-center py-12">
            <AlertTriangle className="mx-auto h-14 w-14 text-slate-300" />
            <p className="mt-3 text-slate-500">No issues reported</p>
            <p className="mt-1 text-sm text-slate-400">
              Submit a new issue to get assistance
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredIssues.map((issue) => (
              <IssueCard
                key={issue._id}
                issue={issue}
                onView={setSelectedIssue}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="px-4 text-sm font-medium">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages || loading}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}

        {/* Create Modal */}
        {showCreate && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => {
              setShowCreate(false)
              setMediaFiles([])
            }}
          >
            <div
              className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto bg-white rounded-2xl p-4 sm:p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold">Report New Issue</h3>
                <button
                  onClick={() => {
                    setShowCreate(false)
                    setMediaFiles([])
                  }}
                  className="p-1 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Title
                    <input
                      required
                      value={formData.title}
                      onChange={(e) =>
                        setFormData({ ...formData, title: e.target.value })
                      }
                      className={input}
                      placeholder="Brief issue title"
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Category
                    <select
                      required
                      value={formData.category}
                      onChange={(e) =>
                        setFormData({ ...formData, category: e.target.value })
                      }
                      className={input}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c.charAt(0).toUpperCase() + c.slice(1)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Subcategory
                    <input
                      value={formData.subcategory}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          subcategory: e.target.value,
                        })
                      }
                      className={input}
                      placeholder="e.g., Maize streak virus"
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Affected Plot
                    <select
                      value={formData.affectedPlotId}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          affectedPlotId: e.target.value,
                        })
                      }
                      className={input}
                    >
                      <option value="">Select plot (optional)</option>
                      <option value="plot1">Plot A - Maize</option>
                      <option value="plot2">Plot B - Cattle</option>
                    </select>
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Crop/Animal
                    <input
                      value={formData.cropAnimal}
                      onChange={(e) =>
                        setFormData({ ...formData, cropAnimal: e.target.value })
                      }
                      className={input}
                      placeholder="e.g., Maize, Holstein cattle"
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Urgency
                    <select
                      required
                      value={formData.urgency}
                      onChange={(e) =>
                        setFormData({ ...formData, urgency: e.target.value })
                      }
                      className={input}
                    >
                      {URGENCIES.map((u) => (
                        <option key={u} value={u}>
                          {u.charAt(0).toUpperCase() + u.slice(1)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Date Observed
                    <input
                      type="datetime-local"
                      required
                      value={formData.dateObserved}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          dateObserved: e.target.value,
                        })
                      }
                      className={input}
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Contact Preference
                    <select
                      value={formData.contactPreference}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          contactPreference: e.target.value,
                        })
                      }
                      className={input}
                    >
                      <option value="any">Any</option>
                      <option value="phone">Phone call</option>
                      <option value="message">Message</option>
                      <option value="visit">In-person visit</option>
                    </select>
                  </label>
                </div>
                <label className="block text-sm font-medium text-slate-700">
                  Location
                  <div className="grid gap-2 md:grid-cols-3 mt-1">
                    <input
                      value={formData.location.sector}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          location: {
                            ...formData.location,
                            sector: e.target.value,
                          },
                        })
                      }
                      className={input}
                      placeholder="Sector"
                    />
                    <input
                      value={formData.location.cell}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          location: {
                            ...formData.location,
                            cell: e.target.value,
                          },
                        })
                      }
                      className={input}
                      placeholder="Cell"
                    />
                    <input
                      value={formData.location.village}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          location: {
                            ...formData.location,
                            village: e.target.value,
                          },
                        })
                      }
                      className={input}
                      placeholder="Village"
                    />
                  </div>
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Description
                  <textarea
                    required
                    rows={4}
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    className={input}
                    placeholder="Describe the problem in detail..."
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Photos/Videos
                  <div className="flex flex-wrap gap-2 mt-2">
                    <input
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      onChange={(e) =>
                        setMediaFiles(Array.from(e.target.files || []))
                      }
                      className="text-sm"
                    />
                    {mediaFiles.map((f, i) => (
                      <div
                        key={i}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 rounded text-xs"
                      >
                        {f.name}
                        <button
                          type="button"
                          onClick={() =>
                            setMediaFiles(mediaFiles.filter((_, j) => j !== i))
                          }
                          className="text-red-500 ml-1"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </label>
                <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreate(false)
                      setMediaFiles([])
                    }}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 transition"
                  >
                    Submit Issue
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Issue Detail Modal */}
        {selectedIssue && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setSelectedIssue(null)}
          >
            <div
              className="w-full max-w-3xl max-h-[90dvh] overflow-y-auto bg-white rounded-2xl p-4 sm:p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-bold">{selectedIssue.title}</h3>
                  <p className="text-sm text-slate-500">
                    Reported {formatDate(selectedIssue.createdAt)}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedIssue(null)}
                  className="p-1 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-6">
                {/* Status Badge */}
                <div className="flex items-center gap-4 flex-wrap">
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-bold ${STATUS_COLORS[selectedIssue.status]}`}
                  >
                    {STATUS_LABELS[selectedIssue.status]}
                  </span>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800`}
                  >
                    {selectedIssue.urgency.toUpperCase()}
                  </span>
                  <span className="px-2 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                    {selectedIssue.category}
                  </span>
                </div>

                {/* Details Grid */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="text-xs font-medium text-slate-500">
                      Farmer
                    </label>
                    <p className="font-medium">
                      {selectedIssue.farmerId?.fullName}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500">
                      Location
                    </label>
                    <p className="font-medium">
                      {selectedIssue.location?.sector},{" "}
                      {selectedIssue.location?.cell},{" "}
                      {selectedIssue.location?.village}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500">
                      Plot
                    </label>
                    <p className="font-medium">
                      {selectedIssue.affectedPlotId?.name || "Not specified"}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500">
                      Crop/Animal
                    </label>
                    <p className="font-medium">
                      {selectedIssue.cropAnimal || "Not specified"}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500">
                      Date Observed
                    </label>
                    <p className="font-medium">
                      {formatDate(selectedIssue.dateObserved)}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500">
                      Contact Preference
                    </label>
                    <p className="font-medium">
                      {selectedIssue.contactPreference}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500">
                      Assigned Officer
                    </label>
                    <p className="font-medium">
                      {selectedIssue.assignedOfficerId?.fullName ||
                        "Not assigned"}
                    </p>
                  </div>
                  {selectedIssue.resolvedAt && (
                    <div>
                      <label className="text-xs font-medium text-slate-500">
                        Resolved
                      </label>
                      <p className="font-medium">
                        {formatDate(selectedIssue.resolvedAt)}
                      </p>
                    </div>
                  )}
                </div>

                {/* Description */}
                <div className="bg-slate-50 rounded-xl p-4">
                  <label className="text-xs font-medium text-slate-500 mb-1 block">
                    Description
                  </label>
                  <p className="whitespace-pre-wrap">
                    {selectedIssue.description}
                  </p>
                </div>

                {/* Media */}
                {selectedIssue.media?.length && (
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-2 block">
                      Evidence
                    </label>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {selectedIssue.media.map((m: any, i: number) => (
                        <div
                          key={i}
                          className="rounded-xl overflow-hidden border border-slate-200"
                        >
                          {m.type === "video" ? (
                            <video
                              src={m.url}
                              controls
                              className="w-full h-40 object-cover"
                            />
                          ) : (
                            <img
                              src={m.url}
                              alt=""
                              className="w-full h-40 object-cover"
                            />
                          )}
                          <div className="p-2 text-xs text-slate-500">
                            {m.caption || `Evidence ${i + 1}`}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Officer Responses */}
                <div>
                  <h4 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                    <MessageSquare size={18} /> Officer Responses
                  </h4>
                  {selectedIssue.responses?.length ? (
                    <div className="space-y-3">
                      {selectedIssue.responses.map((resp: any, i: number) => (
                        <div
                          key={i}
                          className="bg-emerald-50 border border-emerald-100 rounded-xl p-4"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <p className="font-medium text-emerald-900">
                              {resp.officerId?.fullName || "Officer"}
                            </p>
                            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                              {resp.action}
                            </span>
                          </div>
                          <p className="text-sm text-slate-700">{resp.text}</p>
                          {resp.media?.length && (
                            <div className="flex gap-2 mt-2">
                              {resp.media.map((url: string, j: number) => (
                                <img
                                  key={j}
                                  src={url}
                                  alt=""
                                  className="w-20 h-20 rounded-lg object-cover"
                                />
                              ))}
                            </div>
                          )}
                          <p className="text-xs text-slate-500 mt-2">
                            {formatDate(resp.createdAt)}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-slate-500 py-4">
                      No officer responses yet
                    </p>
                  )}
                </div>

                {/* Resolution */}
                {selectedIssue.resolution && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                    <h4 className="font-semibold text-emerald-900 mb-2">
                      Resolution
                    </h4>
                    <p className="text-slate-700">{selectedIssue.resolution}</p>
                  </div>
                )}

                {selectedIssue.feedback && (
                  <div className="bg-slate-50 rounded-xl p-4">
                    <h4 className="font-semibold text-slate-900 mb-2">
                      Farmer Feedback
                    </h4>
                    <p className="text-slate-700">{selectedIssue.feedback}</p>
                    {selectedIssue.satisfactionRating && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="font-medium">Satisfaction:</span>
                        {Array.from({ length: 5 }, (_, i) => (
                          <Star
                            key={i}
                            className={`w-5 h-5 ${
                              i < selectedIssue.satisfactionRating
                                ? "fill-yellow-400 text-yellow-400"
                                : "text-slate-300"
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </FullPageLayout>
  )
}

function IssueCard({ issue, onView }: { issue: any; onView: (i: any) => void }) {
  return (
    <div className={card} onClick={() => onView(issue)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-bold ${STATUS_COLORS[issue.status]}`}
            >
              {STATUS_LABELS[issue.status]}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800`}
            >
              {issue.urgency.toUpperCase()}
            </span>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
              {issue.category}
            </span>
          </div>
          <h4 className="font-bold text-slate-900 truncate mb-1">
            {issue.title}
          </h4>
          <p className="text-sm text-slate-500 truncate">{issue.description}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="text-right">
            <p className="text-xs text-slate-500">Reported</p>
            <p className="font-medium">{formatDate(issue.createdAt)}</p>
          </div>
          {issue.assignedOfficerId && (
            <span className="px-2 py-1 text-xs bg-purple-100 text-purple-800 rounded-full">
              Assigned
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-slate-100 text-sm text-slate-500">
        <span className="flex items-center gap-1">
          <MapPin size={14} /> {issue.location?.sector}, {issue.location?.cell}
        </span>
        <span className="flex items-center gap-1">
          <Calendar size={14} /> {formatDate(issue.dateObserved)}
        </span>
        {issue.affectedPlotId && (
          <span className="flex items-center gap-1">
            <Package size={14} /> {issue.affectedPlotId.name}
          </span>
        )}
      </div>
    </div>
  )
}
