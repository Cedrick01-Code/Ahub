import React, { useState, useEffect } from "react"
import {
  Megaphone,
  Send,
  Clock,
  Calendar,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader2,
  Edit,
  Trash2,
  Archive,
  RotateCcw,
  MoreVertical,
} from "lucide-react"
import { operationsApi } from "../../lib/operationsApi"
import { useAnnounce } from "../../lib/announce"

type Row = Record<string, any>

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm shadow-xs transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-100"
const selectClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm shadow-xs transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-100"

const statusColors = {
  draft: "bg-slate-100 text-slate-700",
  published: "bg-emerald-100 text-emerald-700",
  archived: "bg-slate-100 text-slate-500",
}

/**
 * Custom DateTime Input with AM/PM support
 * Allows users to type date and time in 12-hour format with AM/PM
 */
function DateTimeInput({
  label,
  value,
  onChange,
  min,
  max,
  placeholder,
  helperText,
  error,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  min?: string
  max?: string
  placeholder?: string
  helperText?: string
  error?: React.ReactNode
}) {
  const [dateValue, setDateValue] = useState("")
  const [timeValue, setTimeValue] = useState("")
  const [ampm, setAmpm] = useState<"AM" | "PM">("AM")

  // Parse value on change
  useEffect(() => {
    if (value) {
      const date = new Date(value)
      if (!isNaN(date.getTime())) {
        // Format date as YYYY-MM-DD
        const yyyy = date.getFullYear()
        const mm = String(date.getMonth() + 1).padStart(2, "0")
        const dd = String(date.getDate()).padStart(2, "0")
        setDateValue(`${yyyy}-${mm}-${dd}`)
        
        // Format time as 12-hour
        let hours = date.getHours()
        const minutes = String(date.getMinutes()).padStart(2, "0")
        const newAmpm = hours >= 12 ? "PM" : "AM"
        hours = hours % 12 || 12
        setTimeValue(`${String(hours).padStart(2, "0")}:${minutes}`)
        setAmpm(newAmpm)
      } else {
        setDateValue("")
        setTimeValue("")
        setAmpm("AM")
      }
    } else {
      setDateValue("")
      setTimeValue("")
      setAmpm("AM")
    }
  }, [value])

  const combineAndEmit = () => {
    if (!dateValue) {
      onChange("")
      return
    }
    let hours = parseInt(timeValue.split(":")[0] || "12", 10)
    const minutes = timeValue.split(":")[1] || "00"
    
    if (ampm === "PM" && hours !== 12) hours += 12
    if (ampm === "AM" && hours === 12) hours = 0
    
    const isoString = `${dateValue}T${String(hours).padStart(2, "0")}:${minutes}`
    onChange(isoString)
  }

  return (
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1">{label}</label>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="date"
          className={inputClass}
          value={dateValue}
          onChange={(e) => {
            setDateValue(e.target.value)
            combineAndEmit()
          }}
          min={min}
          max={max}
          placeholder={placeholder}
        />
        <div className="flex items-center gap-1 sm:flex-1">
          <input
            type="time"
            className={`${inputClass} flex-1`}
            value={timeValue}
            onChange={(e) => {
              setTimeValue(e.target.value)
              combineAndEmit()
            }}
            step={60}
          />
          <select
            className={`${selectClass} w-24`}
            value={ampm}
            onChange={(e) => {
              setAmpm(e.target.value as "AM" | "PM")
              combineAndEmit()
            }}
          >
            <option value="AM">AM</option>
            <option value="PM">PM</option>
          </select>
        </div>
      </div>
      {helperText && <p className="text-[10px] text-slate-500 mt-1">{helperText}</p>}
      {error && <p className="text-[10px] text-red-600 mt-1">{error}</p>}
    </div>
  )
}

const priorityColors = {
  normal: "bg-blue-100 text-blue-700",
  high: "bg-orange-100 text-orange-700",
  urgent: "bg-red-100 text-red-700",
}

const priorityCardColors = {
  normal: "border-blue-200 bg-blue-50/30",
  high: "border-orange-200 bg-orange-50/30",
  urgent: "border-red-200 bg-red-50/30 ring-2 ring-red-100",
}

export function AnnouncementsPublishPage({
  portal = "sector",
}: {
  portal?: string
}) {
  const [announcements, setAnnouncements] = useState<Row[]>([])
  const [title, setTitle] = useState("")
  const [content, setContent] = useState("")
  const [priority, setPriority] = useState<"normal" | "high" | "urgent">("normal")
  const [status, setStatus] = useState<"draft" | "published">("draft")
  const [publishAt, setPublishAt] = useState("")
  const [expiresAt, setExpiresAt] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft" | "archived">("all")
  const [loading, setLoading] = useState(true)
  const [publishing, setPublishing] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const { announce } = useAnnounce()

  const minPublishAt = new Date().toISOString().slice(0, 16)
  const maxPublishAt = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16)

  const [searchQuery, setSearchQuery] = useState("")
  const [searchDebounced, setSearchDebounced] = useState("")
  const [dateFilter, setDateFilter] = useState<"all" | "created" | "published" | "scheduled" | "expires">("all")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setSearchDebounced(searchQuery), 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const loadAnnouncements = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== "all") params.set("status", statusFilter)
      if (searchDebounced) params.set("search", searchDebounced)
      if (dateFilter !== "all") params.set("dateFilter", dateFilter)
      if (dateFrom) params.set("dateFrom", dateFrom)
      if (dateTo) params.set("dateTo", dateTo)
      const r = await operationsApi<{ items: Row[]; total: number; page: number; pages: number }>(`/announcements?${params}`)
      setAnnouncements(r.items || [])
    } catch (e: any) {
      announce(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAnnouncements()
  }, [statusFilter, searchDebounced, dateFilter, dateFrom, dateTo])

  // Validation: expiresAt must be after publishAt
  const hasDateError = publishAt && expiresAt && new Date(expiresAt) <= new Date(publishAt)

  const resetForm = () => {
    setTitle("")
    setContent("")
    setPriority("normal")
    setStatus("draft")
    setPublishAt("")
    setExpiresAt("")
    setEditingId(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !content.trim()) return

    setPublishing(true)
    try {
      const payload: Record<string, any> = {
        title,
        body: content,
        priority,
        status,
      }
      if (publishAt) payload.publishAt = publishAt
      if (expiresAt) payload.expiresAt = expiresAt

      if (editingId) {
        await operationsApi(`/announcements/${editingId}`, "PATCH", payload)
        announce("Announcement updated.")
      } else {
        await operationsApi("/announcements", "POST", payload)
        announce(status === "published" ? "Announcement published." : "Announcement saved as draft.")
      }
      resetForm()
      await loadAnnouncements()
    } catch (e: any) {
      announce(e.message || "Could not save announcement.")
    } finally {
      setPublishing(false)
    }
  }

  const handleAction = async (action: string, id: string) => {
    try {
      switch (action) {
        case "publish":
          await operationsApi(`/announcements/${id}`, "PATCH", { status: "published" })
          announce("Announcement published.")
          break
        case "archive":
          await operationsApi(`/announcements/${id}`, "PATCH", { status: "archived" })
          announce("Announcement archived.")
          break
        case "restore":
          await operationsApi(`/announcements/${id}`, "PATCH", { status: "draft", archivedAt: null })
          announce("Announcement restored to draft.")
          break
        case "edit":
          const ann = announcements.find((a) => a._id === id)
          if (ann) {
            setEditingId(id)
            setTitle(ann.title)
            setContent(ann.body || ann.content || "")
            setPriority(ann.priority || "normal")
            setStatus(ann.status)
            setPublishAt(ann.publishAt ? new Date(ann.publishAt).toISOString().slice(0, 16) : "")
            setExpiresAt(ann.expiresAt ? new Date(ann.expiresAt).toISOString().slice(0, 16) : "")
          }
          return
        case "delete":
          if (!window.confirm("Are you sure you want to delete this announcement?")) return
          await operationsApi(`/announcements/${id}`, "DELETE")
          announce("Announcement deleted.")
          break
      }
      await loadAnnouncements()
    } catch (e: any) {
      announce(e.message || "Action failed.")
    }
  }

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "—"
    return new Date(dateStr).toLocaleDateString()
  }

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return "—"
    return new Date(dateStr).toLocaleString()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Megaphone className="text-emerald-600" size={26} />
            Regional Announcements & Advisories
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Publish official updates, advisories, and notices to farmers across your region.
          </p>
        </div>
      </div>

      {/* Publish Form */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Send size={18} className="text-emerald-700" />
          {editingId ? "Edit Announcement" : "Publish New Advisory"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
            <input
              type="text"
              required
              className={inputClass}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Mandatory Cattle Vaccination Notice"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Message Content</label>
            <textarea
              required
              rows={4}
              className={inputClass}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write the complete advisory or instructions for farmers..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select className={selectClass} value={status} onChange={(e) => setStatus(e.target.value as "draft" | "published")}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
              <select
                className={selectClass}
                value={priority}
                onChange={(e) => setPriority(e.target.value as "normal" | "high" | "urgent")}
              >
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DateTimeInput
              label="Schedule Publish"
              value={publishAt}
              onChange={setPublishAt}
              min={minPublishAt}
              max={maxPublishAt}
              placeholder="Now or future (max 5 days)"
              helperText="Auto-publishes at selected time. Leave empty for immediate."
            />
            <DateTimeInput
              label="Expires At"
              value={expiresAt}
              onChange={setExpiresAt}
              placeholder="Optional"
              helperText="Auto-archives after this date."
              error={hasDateError ? "Expires At must be after Schedule Publish." : undefined}
            />
          </div>

          <div className="flex justify-end gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50 transition min-h-[44px]"
              >
                <XCircle size={16} />
                <span>Cancel Edit</span>
              </button>
            )}
            <button
              type="submit"
              disabled={publishing || hasDateError}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-emerald-800 transition disabled:opacity-50 min-h-[44px]"
            >
              <Loader2 size={16} className={publishing ? "animate-spin" : "hidden"} />
              <Send size={16} className={publishing ? "hidden" : "inline"} />
              <span>{publishing ? "Saving…" : editingId ? "Update" : "Save"}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Status Filter & Search */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row gap-3 mb-3">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Search</label>
            <input
              type="search"
              className={inputClass}
              placeholder="Search by title, content..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-2 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date Field</label>
              <select className={selectClass} value={dateFilter} onChange={(e) => setDateFilter(e.target.value as any)}>
                <option value="all">All Dates</option>
                <option value="created">Created</option>
                <option value="published">Published</option>
                <option value="scheduled">Scheduled</option>
                <option value="expires">Expires</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">From</label>
              <input type="date" className={inputClass} value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">To</label>
              <input type="date" className={inputClass} value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["all", "published", "draft", "archived"] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                statusFilter === status
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Announcements List */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center justify-between">
          <span>Announcements ({announcements.length})</span>
        </h2>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <Loader2 size={18} className="animate-spin text-emerald-600" />
            Loading announcements…
          </div>
        ) : announcements.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No announcements found.
          </div>
        ) : (
          <div className="space-y-3">
            {announcements.map((a, i) => {
              const isDraft = a.status === "draft"
              const isPublished = a.status === "published"
              const isArchived = a.status === "archived"

              return (
                <div
                  key={a._id || i}
                  className={`rounded-xl border transition-all p-4 space-y-2 ${
                    priorityCardColors[a.priority as keyof typeof priorityCardColors] || "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <b className="text-slate-900 font-bold text-sm sm:text-base truncate">{a.title}</b>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                            statusColors[a.status as keyof typeof statusColors] || "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {a.status?.charAt(0).toUpperCase() + a.status?.slice(1) || "Draft"}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                            priorityColors[a.priority as keyof typeof priorityColors] || "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {a.priority || "normal"}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 mt-1.5 text-[10px] text-slate-500">
                        <span>Created: {formatDateTime(a.createdAt)}</span>
                        {a.publishedAt && <span>Published: {formatDateTime(a.publishedAt)}</span>}
                        {a.publishAt && (
                          <span>
                            <Clock size={10} className="inline-block align-middle mr-0.5" />{" "}
                            Scheduled: {formatDateTime(a.publishAt)}
                          </span>
                        )}
                        {a.expiresAt && (
                          <span>
                            <Calendar size={10} className="inline-block align-middle mr-0.5" />{" "}
                            Expires: {formatDateTime(a.expiresAt)}
                          </span>
                        )}
                        {a.sourceLabel && (
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700">Source: {a.sourceLabel}</span>
                        )}
                      </div>
                    </div>
                    <div className="relative">
                      <button
                        className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition"
                        aria-label="More actions"
                      >
                        <MoreVertical size={18} />
                      </button>
                      <div className="absolute right-0 top-full mt-1 min-w-36 rounded-xl border border-slate-200 bg-white p-1 shadow-lg z-20">
                        {isDraft && (
                          <>
                            <button
                              onClick={() => handleAction("publish", a._id)}
                              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-emerald-700 hover:bg-emerald-50 rounded-lg"
                            >
                              <Send size={14} /> Publish
                            </button>
                            <button
                              onClick={() => handleAction("edit", a._id)}
                              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-blue-700 hover:bg-blue-50 rounded-lg"
                            >
                              <Edit size={14} /> Edit
                            </button>
                            <button
                              onClick={() => handleAction("delete", a._id)}
                              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-rose-700 hover:bg-rose-50 rounded-lg"
                            >
                              <Trash2 size={14} /> Delete
                            </button>
                          </>
                        )}
                        {isPublished && (
                          <>
                            <button
                              onClick={() => handleAction("archive", a._id)}
                              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-amber-700 hover:bg-amber-50 rounded-lg"
                            >
                              <Archive size={14} /> Archive
                            </button>
                            <button
                              onClick={() => handleAction("delete", a._id)}
                              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-rose-700 hover:bg-rose-50 rounded-lg"
                            >
                              <Trash2 size={14} /> Delete
                            </button>
                          </>
                        )}
                        {isArchived && (
                          <>
                            <button
                              onClick={() => handleAction("restore", a._id)}
                              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg"
                            >
                              <RotateCcw size={14} /> Restore to Draft
                            </button>
                            <button
                              onClick={() => handleAction("delete", a._id)}
                              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-rose-700 hover:bg-rose-50 rounded-lg"
                            >
                              <Trash2 size={14} /> Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{a.body || a.content}</p>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}