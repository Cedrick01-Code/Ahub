import React, { useState, useEffect, useMemo } from "react"
import { operationsApi } from "../lib/operationsApi"
import { FullPageLayout } from "../components/FullPageLayout"
import {
  Search,
  Plus,
  Stethoscope,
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
  Truck,
  Pill,
  FileText,
} from "lucide-react"

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-sm transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-100"
const card =
  "portal-panel rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:border-emerald-200 hover:shadow-md sm:p-6"

const ANIMAL_TYPES = [
  "cattle",
  "goats",
  "pigs",
  "poultry",
  "sheep",
  "rabbits",
  "other",
]
const URGENCIES = ["routine", "urgent", "emergency"]
const TIMES = ["morning", "afternoon", "evening", "any"]
const STATUS_COLORS: Record<string, string> = {
  pending: "bg-blue-100 text-blue-800",
  accepted: "bg-indigo-100 text-indigo-800",
  rejected: "bg-rose-100 text-rose-800",
  scheduled: "bg-purple-100 text-purple-800",
  on_the_way: "bg-amber-100 text-amber-800",
  in_progress: "bg-orange-100 text-orange-800",
  completed: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-slate-100 text-slate-700",
}
const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
  scheduled: "Scheduled",
  on_the_way: "On the Way",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
}
const STATUS_FLOW = [
  "pending",
  "accepted",
  "scheduled",
  "on_the_way",
  "in_progress",
  "completed",
]

function formatDate(dateString: string | Date | null | undefined) {
  if (!dateString) return "—"
  return new Date(dateString).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function formatDateTime(dateString: string | Date | null | undefined) {
  if (!dateString) return "—"
  return new Date(dateString).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function FarmerVetVisitsPage() {
  const [visits, setVisits] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [urgencyFilter, setUrgencyFilter] = useState("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedVisit, setSelectedVisit] = useState<any | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [formData, setFormData] = useState({
    title: "",
    animalType: "",
    breed: "",
    numberOfAnimals: 1,
    animalIdentification: "",
    healthProblem: "",
    symptomsDescription: "",
    symptomsStartedAt: new Date().toISOString().slice(0, 16),
    urgency: "routine",
    plotId: "",
    preferredDate: "",
    preferredTime: "any",
    additionalNotes: "",
    location: { sector: "", cell: "", village: "" },
  })
  const [mediaFiles, setMediaFiles] = useState<File[]>([])

  const fetchVisits = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        ...(statusFilter && { status: statusFilter }),
        ...(urgencyFilter && { urgency: urgencyFilter }),
      })
      const result = await operationsApi<{ data: { items: any[]; total: number; pages: number } }>(`/vet-visits?${params}`)
      setVisits(result.data?.items || [])
      setTotalPages(result.data?.pages || 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load visits")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchVisits()
  }, [page, statusFilter, urgencyFilter])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (
      !formData.title.trim() ||
      !formData.animalType ||
      !formData.numberOfAnimals ||
      !formData.healthProblem.trim() ||
      !formData.symptomsDescription.trim() ||
      !formData.urgency
    )
      return
    try {
      const form = new FormData()
      Object.entries(formData).forEach(([k, v]) =>
        form.append(k, typeof v === "object" ? JSON.stringify(v) : String(v)),
      )
      mediaFiles.forEach((f) => form.append("attachments", f))
      await operationsApi("/vet-visits", "POST", form, true)
      setShowCreate(false)
      setFormData({
        title: "",
        animalType: "",
        breed: "",
        numberOfAnimals: 1,
        animalIdentification: "",
        healthProblem: "",
        symptomsDescription: "",
        symptomsStartedAt: new Date().toISOString().slice(0, 16),
        urgency: "routine",
        plotId: "",
        preferredDate: "",
        preferredTime: "any",
        additionalNotes: "",
        location: { sector: "", cell: "", village: "" },
      })
      setMediaFiles([])
      fetchVisits()
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to submit visit request")
    }
  }

  const filteredVisits = useMemo(() => {
    if (!search) return visits
    const q = search.toLowerCase()
    return visits.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        v.healthProblem.toLowerCase().includes(q) ||
        v.animalType.toLowerCase().includes(q),
    )
  }, [visits, search])

  return (
    <FullPageLayout
      title="Vet Visit Requests"
      subtitle="Request veterinary assistance for your animals"
      activeHref="/farmer/vet-visits"
    >
      <div className="space-y-6">
        {/* Header Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              My Vet Visit Requests
            </h2>
            <p className="text-sm text-slate-500">
              Track status and communicate with veterinarians
            </p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-xs"
          >
            <Plus size={16} /> Request Vet Visit
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 bg-white border border-slate-200 rounded-2xl p-3 sm:p-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="search"
              placeholder="Search visits..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className={input + " pl-10"}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
            className={input + " w-full sm:w-auto min-w-0 sm:min-w-[150px]"}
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

        {/* Visits List */}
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
        ) : filteredVisits.length === 0 ? (
          <div className="text-center py-12">
            <Stethoscope className="mx-auto h-14 w-14 text-slate-300" />
            <p className="mt-3 text-slate-500">No vet visit requests</p>
            <p className="mt-1 text-sm text-slate-400">
              Request a visit when your animals need attention
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredVisits.map((visit) => (
              <VisitCard
                key={visit._id}
                visit={visit}
                onView={setSelectedVisit}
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
                <h3 className="text-lg font-bold">Request Veterinary Visit</h3>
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
                    Request Title
                    <input
                      required
                      value={formData.title}
                      onChange={(e) =>
                        setFormData({ ...formData, title: e.target.value })
                      }
                      className={input}
                      placeholder="e.g., Sick dairy cow"
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Animal Type
                    <select
                      required
                      value={formData.animalType}
                      onChange={(e) =>
                        setFormData({ ...formData, animalType: e.target.value })
                      }
                      className={input}
                    >
                      {ANIMAL_TYPES.map((a) => (
                        <option key={a} value={a}>
                          {a.charAt(0).toUpperCase() + a.slice(1)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Breed
                    <input
                      value={formData.breed}
                      onChange={(e) =>
                        setFormData({ ...formData, breed: e.target.value })
                      }
                      className={input}
                      placeholder="e.g., Holstein, Boer"
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Number of Animals
                    <input
                      type="number"
                      min="1"
                      required
                      value={formData.numberOfAnimals}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          numberOfAnimals: Number(e.target.value),
                        })
                      }
                      className={input}
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Animal ID/Tag
                    <input
                      value={formData.animalIdentification}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          animalIdentification: e.target.value,
                        })
                      }
                      className={input}
                      placeholder="Tag number or description"
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Health Problem
                    <input
                      required
                      value={formData.healthProblem}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          healthProblem: e.target.value,
                        })
                      }
                      className={input}
                      placeholder="e.g., Suspected mastitis"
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
                    Symptoms Started
                    <input
                      type="datetime-local"
                      required
                      value={formData.symptomsStartedAt}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          symptomsStartedAt: e.target.value,
                        })
                      }
                      className={input}
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Preferred Date
                    <input
                      type="date"
                      value={formData.preferredDate}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          preferredDate: e.target.value,
                        })
                      }
                      className={input}
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Preferred Time
                    <select
                      value={formData.preferredTime}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          preferredTime: e.target.value,
                        })
                      }
                      className={input}
                    >
                      {TIMES.map((t) => (
                        <option key={t} value={t}>
                          {t.charAt(0).toUpperCase() + t.slice(1)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Plot
                    <select
                      value={formData.plotId}
                      onChange={(e) =>
                        setFormData({ ...formData, plotId: e.target.value })
                      }
                      className={input}
                    >
                      <option value="">Select livestock plot (optional)</option>
                      <option value="plot1">Plot A - Dairy Cattle</option>
                      <option value="plot2">Plot B - Goats</option>
                    </select>
                  </label>
                </div>
                <label className="block text-sm font-medium text-slate-700">
                  Symptoms Description
                  <textarea
                    required
                    rows={3}
                    value={formData.symptomsDescription}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        symptomsDescription: e.target.value,
                      })
                    }
                    className={input}
                    placeholder="Describe symptoms in detail..."
                  />
                </label>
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
                  Attachments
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
                <label className="block text-sm font-medium text-slate-700">
                  Additional Notes
                  <textarea
                    rows={2}
                    value={formData.additionalNotes}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        additionalNotes: e.target.value,
                      })
                    }
                    className={input}
                    placeholder="Any other relevant information..."
                  />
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
                    Submit Request
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Visit Detail Modal */}
        {selectedVisit && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setSelectedVisit(null)}
          >
            <div
              className="w-full max-w-3xl max-h-[90dvh] overflow-y-auto bg-white rounded-2xl p-4 sm:p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-bold">{selectedVisit.title}</h3>
                  <p className="text-sm text-slate-500">
                    Requested {formatDate(selectedVisit.createdAt)}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedVisit(null)}
                  className="p-1 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-6">
                {/* Status Timeline */}
                <div>
                  <h4 className="font-semibold text-slate-900 mb-4">
                    Visit Status
                  </h4>
                  <div className="flex items-center gap-2 overflow-x-auto pb-2">
                    {STATUS_FLOW.map((status, idx) => {
                      const isActive =
                        STATUS_FLOW.indexOf(selectedVisit.status) >= idx
                      const isCurrent = status === selectedVisit.status
                      return (
                        <div
                          key={status}
                          className="flex-shrink-0 flex flex-col items-center"
                        >
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition ${
                              isActive
                                ? "bg-emerald-600 border-emerald-600 text-white"
                                : "bg-slate-100 border-slate-200 text-slate-400"
                            }`}
                          >
                            {isCurrent ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <CheckCircle2 size={16} />
                            )}
                          </div>
                          <span
                            className={`mt-1 text-xs font-medium ${
                              isActive ? "text-emerald-700" : "text-slate-400"
                            }`}
                          >
                            {STATUS_LABELS[status]}
                          </span>
                          {idx < STATUS_FLOW.length - 1 && (
                            <div
                              className={`w-16 h-0.5 mx-1 ${
                                isActive &&
                                idx < STATUS_FLOW.indexOf(selectedVisit.status)
                                  ? "bg-emerald-600"
                                  : "bg-slate-200"
                              }`}
                            />
                          )}
                        </div>
                      )
                    })}
                  </div>
                  <div className="mt-3 flex items-center gap-4 flex-wrap">
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-bold ${STATUS_COLORS[selectedVisit.status]}`}
                    >
                      {STATUS_LABELS[selectedVisit.status]}
                    </span>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800`}
                    >
                      {selectedVisit.urgency.toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <DetailCard
                    title="Animal"
                    value={`${selectedVisit.animalType} ${
                      selectedVisit.breed ? `(${selectedVisit.breed})` : ""
                    }`}
                    icon={<Stethoscope size={16} />}
                  />
                  <DetailCard
                    title="Count"
                    value={selectedVisit.numberOfAnimals}
                    icon={<User size={16} />}
                  />
                  <DetailCard
                    title="ID/Tag"
                    value={selectedVisit.animalIdentification || "—"}
                    icon={<Flag size={16} />}
                  />
                  <DetailCard
                    title="Problem"
                    value={selectedVisit.healthProblem}
                    icon={<AlertTriangle size={16} />}
                  />
                  <DetailCard
                    title="Urgency"
                    value={
                      selectedVisit.urgency.charAt(0).toUpperCase() +
                      selectedVisit.urgency.slice(1)
                    }
                    icon={<Clock size={16} />}
                  />
                  <DetailCard
                    title="Preferred Date"
                    value={
                      selectedVisit.preferredDate
                        ? formatDate(selectedVisit.preferredDate)
                        : "Any"
                    }
                    icon={<Calendar size={16} />}
                  />
                  <DetailCard
                    title="Preferred Time"
                    value={
                      selectedVisit.preferredTime.charAt(0).toUpperCase() +
                      selectedVisit.preferredTime.slice(1)
                    }
                    icon={<Clock size={16} />}
                  />
                  <DetailCard
                    title="Plot"
                    value={selectedVisit.plotId?.name || "Not specified"}
                    icon={<MapPin size={16} />}
                  />
                  <DetailCard
                    title="Location"
                    value={`${selectedVisit.location?.sector}, ${selectedVisit.location?.cell}, ${selectedVisit.location?.village}`}
                    icon={<MapPin size={16} />}
                  />
                </div>

                {/* Symptoms */}
                <div className="bg-slate-50 rounded-xl p-4">
                  <label className="text-xs font-medium text-slate-500 mb-1 block">
                    Symptoms Description
                  </label>
                  <p className="whitespace-pre-wrap">
                    {selectedVisit.symptomsDescription}
                  </p>
                  {selectedVisit.additionalNotes && (
                    <p className="mt-2 text-sm text-slate-600">
                      <span className="font-medium">Notes:</span>{" "}
                      {selectedVisit.additionalNotes}
                    </p>
                  )}
                </div>

                {/* Symptoms Started */}
                <div className="bg-slate-50 rounded-xl p-4">
                  <label className="text-xs font-medium text-slate-500 mb-1 block">
                    Symptoms Started
                  </label>
                  <p className="font-medium">
                    {formatDateTime(selectedVisit.symptomsStartedAt)}
                  </p>
                </div>

                {/* Media */}
                {selectedVisit.attachments?.length && (
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-2 block">
                      Attachments
                    </label>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {selectedVisit.attachments.map((m: any, i: number) => (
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
                            {m.caption || `Attachment ${i + 1}`}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Vet Details (if assigned) */}
                {selectedVisit.assignedVetId && (
                  <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                    <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                      <User size={18} /> Assigned Veterinarian
                    </h4>
                    <p className="font-medium">
                      {selectedVisit.assignedVetId.fullName}
                    </p>
                    {selectedVisit.scheduledAt && (
                      <p className="mt-1">
                        <span className="font-medium">Scheduled:</span>{" "}
                        {formatDateTime(selectedVisit.scheduledAt)}
                      </p>
                    )}
                    {selectedVisit.startedAt && (
                      <p className="mt-1">
                        <span className="font-medium">Started:</span>{" "}
                        {formatDateTime(selectedVisit.startedAt)}
                      </p>
                    )}
                    {selectedVisit.completedAt && (
                      <p className="mt-1">
                        <span className="font-medium">Completed:</span>{" "}
                        {formatDateTime(selectedVisit.completedAt)}
                      </p>
                    )}
                  </div>
                )}

                {/* Diagnosis & Treatment */}
                {(selectedVisit.diagnosis ||
                  selectedVisit.treatment ||
                  selectedVisit.medication ||
                  selectedVisit.followUpRecommendations) && (
                  <div className="space-y-4">
                    <h4 className="font-semibold text-slate-900 flex items-center gap-2">
                      <FileText size={18} /> Visit Report
                    </h4>
                    {selectedVisit.diagnosis && (
                      <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
                        <h5 className="font-medium text-emerald-900 mb-1">
                          Diagnosis
                        </h5>
                        <p className="text-slate-700">
                          {selectedVisit.diagnosis}
                        </p>
                      </div>
                    )}
                    {selectedVisit.treatment && (
                      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                        <h5 className="font-medium text-blue-900 mb-1">
                          Treatment
                        </h5>
                        <p className="text-slate-700">
                          {selectedVisit.treatment}
                        </p>
                      </div>
                    )}
                    {selectedVisit.medication && (
                      <div className="bg-purple-50 border border-purple-100 rounded-xl p-4">
                        <h5 className="font-medium text-purple-900 mb-1 flex items-center gap-2">
                          <Pill size={16} /> Medication
                        </h5>
                        <p className="text-slate-700">
                          {selectedVisit.medication}
                        </p>
                      </div>
                    )}
                    {selectedVisit.followUpRecommendations && (
                      <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
                        <h5 className="font-medium text-amber-900 mb-1">
                          Follow-up Recommendations
                        </h5>
                        <p className="text-slate-700">
                          {selectedVisit.followUpRecommendations}
                        </p>
                        {selectedVisit.followUpDate && (
                          <p className="mt-1">
                            <span className="font-medium">Follow-up Date:</span>{" "}
                            {formatDate(selectedVisit.followUpDate)}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Messages/Conversation */}
                {selectedVisit.messages?.length && (
                  <div className="border-t border-slate-200 pt-6">
                    <h4 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                      <MessageSquare size={18} /> Conversation
                    </h4>
                    <div className="space-y-3 max-h-60 overflow-y-auto">
                      {selectedVisit.messages.map((msg: any, idx: number) => (
                        <div
                          key={idx}
                          className={`flex ${
                            msg.senderId === selectedVisit.farmerId?._id
                              ? "justify-end"
                              : "justify-start"
                          }`}
                        >
                          <div
                            className={`max-w-[70%] p-3 rounded-2xl ${
                              msg.senderId === selectedVisit.farmerId?._id
                                ? "bg-emerald-100 text-emerald-900 rounded-tr-md"
                                : "bg-slate-100 text-slate-900 rounded-tl-md"
                            }`}
                          >
                            <p className="text-sm">{msg.text}</p>
                            <p className="text-xs opacity-60 mt-1">
                              {formatDateTime(msg.createdAt)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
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

function DetailCard({
  title,
  value,
  icon,
}: {
  title: string
  value: string
  icon: React.ReactNode
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <div className="flex items-center gap-2 text-slate-500 mb-1">{icon}</div>
      <p className="text-xs font-medium text-slate-500">{title}</p>
      <p className="font-semibold text-slate-900">{value}</p>
    </div>
  )
}

function VisitCard({ visit, onView }: { visit: any; onView: (v: any) => void }) {
  return (
    <div className={card} onClick={() => onView(visit)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-bold ${STATUS_COLORS[visit.status]}`}
            >
              {STATUS_LABELS[visit.status]}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800`}
            >
              {visit.urgency.toUpperCase()}
            </span>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
              {visit.animalType}
            </span>
          </div>
          <h4 className="font-bold text-slate-900 truncate mb-1">
            {visit.title}
          </h4>
          <p className="text-sm text-slate-500 truncate">
            {visit.healthProblem}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="text-right">
            <p className="text-xs text-slate-500">Requested</p>
            <p className="font-medium">{formatDate(visit.createdAt)}</p>
          </div>
          {visit.assignedVetId && (
            <span className="px-2 py-1 text-xs bg-purple-100 text-purple-800 rounded-full">
              Vet Assigned
            </span>
          )}
          {visit.scheduledAt && (
            <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
              Scheduled
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-slate-100 text-sm text-slate-500">
        <span className="flex items-center gap-1">
          <User size={14} /> {visit.numberOfAnimals} {visit.animalType}
        </span>
        <span className="flex items-center gap-1">
          <MapPin size={14} /> {visit.location?.sector}, {visit.location?.cell}
        </span>
        <span className="flex items-center gap-1">
          <Calendar size={14} />{" "}
          {visit.preferredDate ? formatDate(visit.preferredDate) : "Any"}
        </span>
      </div>
    </div>
  )
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: "RWF",
    minimumFractionDigits: 0,
  }).format(amount)
}
