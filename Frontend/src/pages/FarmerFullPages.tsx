import { FarmerProductionDashboard } from "../portals/FarmerProductionDashboard"
import { PlotRegistrationWizard, type PlotData } from "../portals/PlotRegistrationWizard"
import { productionApi } from "../lib/productionApi"
import { useAnnounce } from "../lib/announce"
import { useNavigate } from "react-router-dom"
import { AgricultureWeatherPanel } from "../portals/AgricultureWeatherPanel"
import { FarmerCourses } from "../portals/FarmerCourses"
import { FarmerLearning } from "../portals/FarmerLearning"
import { AIChat } from "../components/AIChat"
import { operationsApi } from "../lib/operationsApi"
import { API_BASE_URL } from "../lib/apiBase"
import { removePushSubscriptionOnLogout } from "../components/PushNotificationControl"
import { useState, useEffect, useMemo } from "react"
import { FarmerMarketPage } from "./FarmerMarketPage"
import { FarmerOrdersPage } from "./FarmerOrdersPage"
import { FarmerMessagesPage } from "./FarmerMessagesPage"
import { FarmerIssuesPage } from "./FarmerIssuesPage"
import { FarmerVetVisitsPage } from "./FarmerVetVisitsPage"
import {
  Megaphone,
  Bell,
  Calendar,
  User,
  Building2,
  MapPinned,
  Home,
  Globe,
  Archive,
  RotateCcw,
  Edit,
  Trash2,
  MoreHorizontal,
  Eye,
  Search,
  Plus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  AlertTriangle,
  Type,
  X,
  CheckCircle2,
  CircleCheck,
} from "lucide-react"
import { FullPageLayout } from "../components/FullPageLayout"

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-sm transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-100"

function getLevelForPortal(p: string) {
  const map: Record<string, string> = {
    sector: "local",
    district: "district",
    province: "province",
    rab: "national",
  }
  return map[p] || "local"
}
function getLevelLabel(level: string) {
  const labels: Record<string, string> = {
    local: "Local (Sector)",
    district: "District",
    province: "Province",
    national: "National",
  }
  return labels[level] || level
}
function getLevelBadge(level: string) {
  const styles: Record<string, string> = {
    national: "bg-purple-100 text-purple-800",
    province: "bg-blue-100 text-blue-800",
    district: "bg-amber-100 text-amber-800",
    local: "bg-emerald-100 text-emerald-800",
  }
  const icons: Record<string, React.ReactNode> = {
    national: <ShieldCheck size={10} />,
    province: <Building2 size={10} />,
    district: <MapPinned size={10} />,
    local: <Home size={10} />,
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${styles[level] || "bg-slate-100 text-slate-800"}`}
    >
      {icons[level]}
      {level.charAt(0).toUpperCase() + level.slice(1)}
    </span>
  )
}
function getStatusBadge(status: string) {
  const styles: Record<string, string> = {
    published: "bg-emerald-100 text-emerald-800",
    draft: "bg-slate-100 text-slate-700",
    archived: "bg-rose-100 text-rose-800",
  }
  const icons: Record<string, React.ReactNode> = {
    published: <Eye size={10} />,
    draft: <Type size={10} />,
    archived: <Archive size={10} />,
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status] || "bg-slate-100 text-slate-700"}`}
    >
      {icons[status]}
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}
function getPriorityBadge(priority: string) {
  const styles: Record<string, string> = {
    normal: "bg-slate-100 text-slate-700",
    high: "bg-amber-100 text-amber-800",
    urgent: "bg-rose-100 text-rose-800 animate-pulse",
  }
  const icons: Record<string, React.ReactNode> = {
    normal: <AlertTriangle size={10} />,
    high: <AlertTriangle size={10} />,
    urgent: <AlertTriangle size={10} className="text-rose-600" />,
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[priority] || "bg-slate-100 text-slate-700"}`}
    >
      {icons[priority]}
      {priority.charAt(0).toUpperCase() + priority.slice(1)}
    </span>
  )
}
function formatDate(dateString: string | Date | null | undefined) {
  if (!dateString) return "—"
  const date = new Date(dateString)
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}
function formatRelativeTime(
  dateString: string | Date | null | undefined,
): string {
  if (!dateString) return ""
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return ""
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (diffInSeconds < 30) return "Just now"
  if (diffInSeconds < 60) return `${diffInSeconds}s ago`
  const diffInMinutes = Math.floor(diffInSeconds / 60)
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`
  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) return `${diffInHours}h ago`
  const diffInDays = Math.floor(diffInHours / 24)
  if (diffInDays < 30) return `${diffInDays}d ago`
  const diffInMonths = Math.floor(diffInDays / 30)
  if (diffInMonths < 12) return `${diffInMonths}mo ago`
  return `${Math.floor(diffInMonths / 12)}y ago`
}

export function FarmerWeatherPage() {
  const [weather, setWeather] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const loadWeather = async () => {
    setLoading(true)
    setError("")
    try {
      const result = await operationsApi<{ data: any }>("/weather")
      setWeather(result.data)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Weather unavailable")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadWeather()
  }, [])

  const current = weather?.current || {}
  const forecast = Array.isArray(weather?.forecast) ? weather.forecast : []

  return (
    <FullPageLayout
      title="Weather & Agricultural Forecast"
      subtitle="Live conditions and seven-day outlook for your registered farm area"
      activeHref="/farmer/weather"
    >
      {loading && <div className="py-12 text-center text-sm text-slate-500">Loading live weather…</div>}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
          <button type="button" onClick={() => void loadWeather()} className="ml-3 font-bold underline">Try again</button>
        </div>
      )}
      {!loading && !error && weather && (
        <div className="space-y-5">
          <section className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
              {weather.location?.resolvedName || weather.location?.name || "Your farm area"}
            </p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-4xl font-black text-slate-900">
                  {current.temperature_2m ?? weather.currentTemp ?? "—"}°C
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-700">
                  {current.condition || weather.condition || "Current conditions"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border border-amber-100 bg-white/80 p-3">
                  <p className="text-xs text-slate-500">Humidity</p>
                  <p className="font-bold text-slate-900">{current.relative_humidity_2m ?? weather.humidity ?? "—"}%</p>
                </div>
                <div className="rounded-xl border border-amber-100 bg-white/80 p-3">
                  <p className="text-xs text-slate-500">Wind</p>
                  <p className="font-bold text-slate-900">{current.wind_speed_10m ?? "—"} km/h</p>
                </div>
                <div className="rounded-xl border border-amber-100 bg-white/80 p-3">
                  <p className="text-xs text-slate-500">Feels like</p>
                  <p className="font-bold text-slate-900">{current.apparent_temperature ?? "—"}°C</p>
                </div>
                <div className="rounded-xl border border-amber-100 bg-white/80 p-3">
                  <p className="text-xs text-slate-500">Current rain</p>
                  <p className="font-bold text-slate-900">{current.precipitation ?? "—"} mm</p>
                </div>
              </div>
            </div>
            <p className="mt-4 text-xs text-slate-500">Live weather supplied by {weather.source || "Open-Meteo"}.</p>
          </section>

          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-slate-900">Seven-day field forecast</h2>
              <button type="button" onClick={() => void loadWeather()} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                Refresh forecast
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {forecast.map((day: any) => (
                <article key={day.date} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <p className="font-bold text-slate-900">
                    {new Date(day.date + "T12:00:00+02:00").toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">{day.condition}</p>
                  <p className="mt-2 text-2xl font-extrabold text-slate-900">
                    {Math.round(day.temperatureMax)}° / {Math.round(day.temperatureMin)}°
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-blue-50 p-2">
                      <p className="text-blue-700">Rain chance</p>
                      <p className="font-bold text-blue-950">{day.precipitationProbability}%</p>
                    </div>
                    <div className="rounded-lg bg-sky-50 p-2">
                      <p className="text-sky-700">Rainfall</p>
                      <p className="font-bold text-sky-950">{Number(day.precipitation || 0).toFixed(1)} mm</p>
                    </div>
                    <div className="rounded-lg bg-emerald-50 p-2">
                      <p className="text-emerald-700">ET0</p>
                      <p className="font-bold text-emerald-950">{Number(day.et0 || 0).toFixed(1)} mm</p>
                    </div>
                    <div className="rounded-lg bg-violet-50 p-2">
                      <p className="text-violet-700">GDD (base 10°C)</p>
                      <p className="font-bold text-violet-950">{Number(day.gddBase10C || 0).toFixed(1)}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-slate-600">
                    Spray conditions: <strong>{day.sprayWindow === "potential" ? "Potentially suitable" : "Avoid / reassess"}</strong>
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Disease-weather indicator: <strong className="capitalize">{day.diseaseRisk || "not assessed"}</strong>
                  </p>
                </article>
              ))}
            </div>
            {!forecast.length && <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">No forecast days were returned for this location.</p>}
          </section>

          {weather.agriculture && (
            <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5">
              <h2 className="font-extrabold text-emerald-950">Agricultural indicators</h2>
              <p className="mt-2 text-sm leading-relaxed text-emerald-900">{weather.agriculture.note}</p>
              <p className="mt-2 text-xs text-emerald-800">Spray and disease indicators are weather-based screening signals, not pesticide instructions or disease diagnoses. Follow product labels and local agricultural advice.</p>
            </section>
          )}
        </div>
      )}
      <AgricultureWeatherPanel />
    </FullPageLayout>
  )
}

export function FarmerPlotsPage() {
  return (
    <FullPageLayout
      title="Production Units"
      subtitle="Register and manage your farm plots & livestock"
      activeHref="/farmer/plots"
    >
      <FarmerProductionDashboard />
    </FullPageLayout>
  )
}

export function FarmerProductionRegisterPage() {
  const navigate = useNavigate()
  const announce = useAnnounce()

  const handleRegister = async (plot: PlotData) => {
    const isDraft = Boolean(plot.isDraft)
    const metadata = {
      category: plot.category,
      plotId: plot.plotId,
      ownership: plot.ownership,
      soilType: plot.soilType,
      irrigationMethod: plot.irrigation,
      crop: plot.category === "plants" ? {
        cropName: plot.cropName.trim(),
        cropVariety: plot.cropVariety.trim(),
        plantingDate: plot.plantingDate,
        expectedHarvest: plot.expectedHarvest,
        expectedYield: plot.expectedYield ? Number(plot.expectedYield) : null,
        yieldUnit: plot.yieldUnit,
        currentGrowthStage: "prepared",
      } : undefined,
      livestock: plot.category === "animals" ? {
        animalType: plot.animalType,
        breed: plot.breed.trim(),
        population: Number.parseInt(plot.population, 10) || 0,
      } : undefined,
      description: plot.description.trim(),
    }

    const created = await productionApi.createUnit({
      name: plot.name.trim(),
      unitType: plot.category === "plants" ? "crop" : "livestock",
      area: plot.area ? Number(plot.area) : null,
      areaUnit: plot.unit,
      location: {
        village: plot.village.trim(),
        cell: plot.cell.trim(),
        gpsCoordinates: plot.gpsLatitude && plot.gpsLongitude
          ? { latitude: Number(plot.gpsLatitude), longitude: Number(plot.gpsLongitude) }
          : null,
        soilType: plot.soilType,
        irrigationMethod: plot.irrigation,
      },
      status: isDraft ? "draft" : plot.status,
      metadata,
    })

    const unitId = created?.id || created?._id
    if (!unitId) throw new Error("The unit was saved, but the API did not return its identifier.")

    let detailSaveWarning = ""
    try {
      if (plot.category === "plants" && plot.cropName.trim()) {
        await productionApi.createCropMonitoring(unitId, {
          cropType: plot.cropName.trim(),
          variety: plot.cropVariety.trim(),
          plantedAt: plot.plantingDate || null,
          expectedHarvestAt: plot.expectedHarvest || null,
          quantity: plot.expectedYield ? Number(plot.expectedYield) : null,
          unit: plot.yieldUnit,
          status: isDraft ? "planned" : "growing",
          ...metadata.crop,
        })
      } else if (
        plot.category === "animals" &&
        plot.animalType &&
        (!isDraft || plot.population.trim())
      ) {
        await productionApi.createLivestockPopulation(unitId, {
          species: plot.animalType,
          breed: plot.breed.trim(),
          quantity: Number.parseInt(plot.population, 10) || 1,
          healthStatus: "healthy",
          ...metadata.livestock,
        })
      }
    } catch (error) {
      detailSaveWarning = error instanceof Error
        ? error.message
        : "Some crop or livestock details could not be saved."
    }

    announce(
      detailSaveWarning
        ? `Unit saved, but its detailed crop/livestock record needs attention: ${detailSaveWarning}`
        : isDraft
          ? "Production unit draft saved"
          : "Production unit registered successfully",
      detailSaveWarning ? "warning" : "success",
    )
    navigate("/farmer/plots", { replace: true })
  }

  return (
    <FullPageLayout
      title="Register Production Unit"
      subtitle="Add a crop plot or livestock unit to your farm"
      activeHref="/farmer/plots"
    >
      <PlotRegistrationWizard
        onSubmit={handleRegister}
        onCancel={() => navigate("/farmer/plots")}
      />
    </FullPageLayout>
  )
}

export function FarmerTasksPage() {
  return (
    <FullPageLayout
      title="Daily Tasks"
      subtitle="View and submit your assigned field tasks"
      activeHref="/farmer/tasks"
    >
      <FarmerLearning role="farmer" announce={() => {}} />
    </FullPageLayout>
  )
}

export function FarmerLearningPage() {
  const announce = useAnnounce()
  let userId: string | undefined
  try {
    const user = JSON.parse(localStorage.getItem("ahub_user") || "null")
    userId = user?.id || user?._id
  } catch {
    userId = undefined
  }
  return (
    <FullPageLayout
      title="Study & Exams"
      subtitle="Read official learning notes in order, track your progress and complete released examinations"
      activeHref="/farmer/learning"
    >
      <FarmerLearning role="farmer" announce={announce} userId={userId} />
    </FullPageLayout>
  )
}

export function FarmerUpdatesPage() {
  return (
    <FullPageLayout
      title="Updates & Announcements"
      subtitle="Sector announcements and bulletins"
      activeHref="/farmer/updates"
    >
      <AnnouncementsPanel portal="farmer" announce={() => {}} />
    </FullPageLayout>
  )
}

export function FarmerAIAssistantPage() {
  return (
    <FullPageLayout
      title="AI Assistant"
      subtitle="Agriculture and loan assistant"
      activeHref="/farmer/ai-assistant"
    >
      <Assistant announce={() => {}} />
    </FullPageLayout>
  )
}

function AnnouncementsPanel({
  portal,
  announce,
}: {
  portal: string
  announce: (message: string) => void
}) {
  const [announcements, setAnnouncements] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [filters, setFilters] = useState({ status: "", search: "" })
  const [showCreate, setShowCreate] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    title: "",
    body: "",
    priority: "normal",
    status: "draft",
  })

  const canManage = ["sector", "district", "province", "rab"].includes(portal)
  const userLevel = getLevelForPortal(portal)

  const fetchAnnouncements = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        ...(filters.status && { status: filters.status }),
        ...(filters.search && { search: filters.search }),
      })
      const result = await operationsApi<{
        items: any[]
        total: number
        pages: number
      }>(`/announcements?${params}`)
      setAnnouncements(result.items || [])
      setTotalPages(result.pages || 1)
    } catch (error) {
      announce(
        error instanceof Error ? error.message : "Failed to load announcements",
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAnnouncements()
  }, [page, filters])

  const handleManage = async (action: string, id: string) => {
    try {
      let result
      switch (action) {
        case "publish":
          result = await operationsApi(`/announcements/${id}/publish`, "POST")
          break
        case "archive":
          result = await operationsApi(`/announcements/${id}/archive`, "POST")
          break
        case "restore":
          result = await operationsApi(`/announcements/${id}`, "PATCH", {
            status: "draft",
            archivedAt: null,
          })
          break
        case "edit":
          setEditingId(id)
          const announce = announcements.find((a) => a._id === id)
          if (announce) {
            setFormData({
              title: announce.title,
              body: announce.body,
              priority: announce.priority || "normal",
              status: announce.status,
            })
          }
          return
        case "delete":
          if (
            !window.confirm(
              "Are you sure you want to delete this announcement?",
            )
          )
            return
          result = await operationsApi(`/announcements/${id}`, "DELETE")
          break
      }
      announce("Announcement updated successfully")
      fetchAnnouncements()
      if (action === "edit") setEditingId(null)
    } catch (error) {
      announce(error instanceof Error ? error.message : "Action failed")
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim() || !formData.body.trim()) return
    try {
      if (editingId) {
        await operationsApi(`/announcements/${editingId}`, "PATCH", formData)
        announce("Announcement updated")
      } else {
        await operationsApi("/announcements", "POST", {
          ...formData,
          level: userLevel,
        })
        announce("Announcement created")
      }
      setShowCreate(false)
      setEditingId(null)
      setFormData({ title: "", body: "", priority: "normal", status: "draft" })
      fetchAnnouncements()
    } catch (error) {
      announce(error instanceof Error ? error.message : "Failed to save")
    }
  }

  const statusOptions = [
    { value: "", label: "All statuses" },
    { value: "published", label: "Published" },
    { value: "draft", label: "Draft" },
    { value: "archived", label: "Archived" },
  ]

  const isFarmerOrCustomer = portal === "farmer" || portal === "customer"

  if (isFarmerOrCustomer) {
    return (
      <div className="space-y-4">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="animate-pulse rounded-xl border border-slate-200 p-5"
              >
                <div className="h-5 bg-slate-200 rounded w-3/4 mb-3" />
                <div className="h-4 bg-slate-200 rounded w-1/2 mb-2" />
                <div className="h-4 bg-slate-200 rounded w-5/6" />
              </div>
            ))}
          </div>
        ) : announcements.length === 0 ? (
          <div className="text-center py-8">
            <Megaphone className="mx-auto h-12 w-12 text-slate-300" />
            <p className="mt-3 text-slate-500">
              No announcements for your region
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {announcements.map((announcement) => (
              <AnnouncementCard
                key={announcement._id}
                announcement={announcement}
                canManage={false}
                onManage={() => {}}
                showFull={true}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  const publishedCount = announcements.filter(
    (a) => a.status === "published",
  ).length
  const draftCount = announcements.filter((a) => a.status === "draft").length
  const urgentCount = announcements.filter(
    (a) => a.priority === "urgent",
  ).length

  return (
    <div className="space-y-6">
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-purple-50 text-purple-700">
              <Megaphone size={16} />
            </span>
            <div>
              <p className="text-xl font-black text-slate-900">
                {announcements.length}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Total Bulletins
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <Eye size={16} />
            </span>
            <div>
              <p className="text-xl font-black text-slate-900">
                {publishedCount}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Published & Live
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-slate-100 text-slate-700">
              <Type size={16} />
            </span>
            <div>
              <p className="text-xl font-black text-slate-900">{draftCount}</p>
              <p className="text-[11px] font-medium text-slate-500">
                Drafts Pending
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-rose-50 text-rose-700">
              <AlertTriangle size={16} />
            </span>
            <div>
              <p className="text-xl font-black text-slate-900">{urgentCount}</p>
              <p className="text-[11px] font-medium text-slate-500">
                Urgent Alerts
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setShowCreate(true)
              setEditingId(null)
              setFormData({
                title: "",
                body: "",
                priority: "normal",
                status: "draft",
                level: "",
              })
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-xs"
          >
            <Plus size={16} /> New Announcement
          </button>
          <div className="flex flex-wrap items-center gap-2 ml-2 border-l border-slate-200 pl-3">
            <select
              value={filters.status}
              onChange={(e) =>
                setFilters({ ...filters, status: e.target.value })
              }
              className={input + " text-sm w-auto"}
            >
              {statusOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <input
              type="search"
              placeholder="Search announcements…"
              value={filters.search}
              onChange={(e) =>
                setFilters({ ...filters, search: e.target.value, page: 1 })
              }
              className={input + " text-sm w-64"}
            />
          </div>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-50"
            >
              <ChevronLeft size={16} />
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages || loading}
              className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-50"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {(showCreate || editingId) && (
        <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h3 className="font-bold text-emerald-900">
                {editingId ? "Edit Announcement" : "Create New Announcement"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowCreate(false)
                  setEditingId(null)
                  setFormData({
                    title: "",
                    body: "",
                    priority: "normal",
                    status: "draft",
                    level: "",
                  })
                }}
                className="p-1 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-200"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                Title
                <input
                  required
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  className={input}
                  placeholder="Announcement title"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Your Scope
                <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-700">
                  <span className="font-medium">
                    {getLevelLabel(userLevel)}
                  </span>
                  <span className="text-slate-400">
                    · Auto-assigned based on your role
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Announcements you create will reach:{" "}
                  {getLevelLabel(userLevel)}
                </p>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Priority
                <select
                  name="priority"
                  value={formData.priority}
                  onChange={(e) =>
                    setFormData({ ...formData, priority: e.target.value })
                  }
                  className={input}
                >
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Status
                <select
                  name="status"
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value })
                  }
                  className={input}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </label>
            </div>
            <label className="block text-sm font-medium text-slate-700">
              Body (supports line breaks)
              <textarea
                name="body"
                required
                rows={6}
                value={formData.body}
                onChange={(e) =>
                  setFormData({ ...formData, body: e.target.value })
                }
                className={input}
                placeholder="Write your announcement here…"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowCreate(false)
                  setEditingId(null)
                  setFormData({
                    title: "",
                    body: "",
                    priority: "normal",
                    status: "draft",
                    level: "",
                  })
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 transition"
              >
                {editingId ? "Update" : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="animate-pulse rounded-xl border border-slate-200 p-5"
            >
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <div className="h-5 bg-slate-200 rounded w-3/4" />
                <div className="h-5 bg-slate-200 rounded w-20" />
              </div>
              <div className="h-4 bg-slate-200 rounded w-full mb-2" />
              <div className="h-4 bg-slate-200 rounded w-5/6" />
            </div>
          ))}
        </div>
      ) : announcements.length === 0 ? (
        <div className="text-center py-12">
          <Megaphone className="mx-auto h-14 w-14 text-slate-300" />
          <p className="mt-3 text-slate-500">No announcements found</p>
          <p className="mt-1 text-sm text-slate-400">
            Create your first announcement to get started
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((announcement) => (
            <AnnouncementCard
              key={announcement._id}
              announcement={announcement}
              canManage={true}
              onManage={handleManage}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function AnnouncementCard({
  announcement,
  canManage,
  onManage,
  showFull = false,
}: {
  announcement: any
  canManage: boolean
  onManage: (action: string, id: string) => void
  showFull?: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [seen, setSeen] = useState(false)
  const [acknowledged, setAcknowledged] = useState(false)
  const body = announcement.body || ""
  const isLong = body.length > 300
  const displayBody =
    showFull || expanded || !isLong ? body : body.slice(0, 300) + "…"
  const handleAction = async (action: string) => {
    setLoading(true)
    try {
      await onManage(action, announcement._id)
    } finally {
      setLoading(false)
    }
  }
  const relTime = formatRelativeTime(
    announcement.publishedAt || announcement.createdAt,
  )

  const handleSeen = async () => {
    if (seen) return
    try {
      await operationsApi(`/announcements/${announcement._id}/seen`, "POST")
      setSeen(true)
    } catch (e) {
      console.error("Failed to mark as seen", e)
    }
  }

  const handleAcknowledge = async () => {
    if (acknowledged) return
    try {
      await operationsApi(
        `/announcements/${announcement._id}/acknowledge`,
        "POST",
      )
      setAcknowledged(true)
      setSeen(true)
    } catch (e) {
      console.error("Failed to acknowledge", e)
    }
  }

  // Auto-mark as seen when expanded or showFull
  useEffect(() => {
    if ((expanded || showFull) && !seen) {
      handleSeen()
    }
  }, [expanded, showFull, seen])

  return (
    <div
      className={`rounded-2xl border transition-all ${
        announcement.priority === "urgent"
          ? "border-rose-300 bg-rose-50/30 ring-2 ring-rose-100"
          : "border-slate-200 bg-white hover:border-emerald-200 hover:shadow-md"
      }`}
    >
      <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <h3 className="font-bold text-slate-900 text-lg pr-2">
                {announcement.title}
              </h3>
              {getLevelBadge(announcement.level)}
              {getStatusBadge(announcement.status)}
              {announcement.priority !== "normal" &&
                getPriorityBadge(announcement.priority)}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              {announcement.authorId && (
                <span className="flex items-center gap-1">
                  <User size={12} />
                  {announcement.authorId.fullName || "Unknown"}
                  {announcement.authorId.portal && (
                    <span className="text-slate-300">·</span>
                  )}
                </span>
              )}
              {announcement.authorId?.portal && (
                <span className="text-xs font-medium uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  {announcement.authorId.portal}
                </span>
              )}
              {announcement.publishedAt && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-950 border border-emerald-100">
                  <Calendar size={12} className="text-emerald-700" />
                  <span>Published {formatDate(announcement.publishedAt)}</span>
                  {relTime && (
                    <span className="font-bold text-emerald-800 bg-emerald-200/60 px-1.5 py-0.5 rounded text-[11px]">
                      {relTime}
                    </span>
                  )}
                </span>
              )}
              {announcement.createdAt && !announcement.publishedAt && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                  <Calendar size={12} className="text-slate-400" />
                  <span>Created {formatDate(announcement.createdAt)}</span>
                  {relTime && (
                    <span className="font-bold text-slate-900 bg-slate-200 px-1.5 py-0.5 rounded text-[11px]">
                      {relTime}
                    </span>
                  )}
                </span>
              )}
            </div>
          </div>
          {canManage && (
            <div className="flex items-center gap-1">
              <div className="relative">
                <button
                  className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition"
                  aria-label="More actions"
                >
                  <MoreHorizontal size={18} />
                </button>
                <div className="absolute right-0 top-full mt-1 min-w-40 rounded-xl border border-slate-200 bg-white p-1 shadow-lg opacity-0 invisible group-data-[open=true]:opacity-100 group-data-[open=true]:visible transition-all z-20">
                  {announcement.status === "draft" && (
                    <button
                      onClick={() => handleAction("publish")}
                      disabled={loading}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-emerald-700 hover:bg-emerald-50 rounded-lg"
                    >
                      <Eye size={14} /> Publish
                    </button>
                  )}
                  {announcement.status === "published" && (
                    <button
                      onClick={() => handleAction("archive")}
                      disabled={loading}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-amber-700 hover:bg-amber-50 rounded-lg"
                    >
                      <Archive size={14} /> Archive
                    </button>
                  )}
                  {announcement.status === "archived" && (
                    <button
                      onClick={() => handleAction("restore")}
                      disabled={loading}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg"
                    >
                      <RotateCcw size={14} /> Restore
                    </button>
                  )}
                  <button
                    onClick={() => handleAction("edit")}
                    disabled={loading}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-blue-700 hover:bg-blue-50 rounded-lg"
                  >
                    <Edit size={14} /> Edit
                  </button>
                  <button
                    onClick={() => handleAction("delete")}
                    disabled={loading}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-rose-700 hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="prose prose-sm max-w-none text-slate-700 leading-relaxed">
          <p className="whitespace-pre-wrap">{displayBody}</p>
        </div>
        {isLong && !showFull && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:text-emerald-900"
          >
            {expanded ? (
              <>
                Show less <ChevronUp size={14} />
              </>
            ) : (
              <>
                Read more <ChevronDown size={14} />
              </>
            )}
          </button>
        )}
        {!canManage && announcement.status === "published" && (
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-medium flex items-center gap-1 ${
                  seen ? "text-emerald-700" : "text-slate-500"
                }`}
              >
                {seen ? (
                  <>
                    <CircleCheck size={12} className="text-emerald-600" />
                    Seen
                  </>
                ) : (
                  <>
                    <Bell size={12} />
                    Mark as seen
                  </>
                )}
              </span>
              {!seen && (
                <button
                  onClick={handleSeen}
                  disabled={loading}
                  className="text-xs font-medium text-emerald-700 hover:text-emerald-900 underline"
                >
                  Click to mark seen
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-medium flex items-center gap-1 ${
                  acknowledged ? "text-emerald-700" : "text-slate-500"
                }`}
              >
                {acknowledged ? (
                  <>
                    <CheckCircle2 size={12} className="text-emerald-600" />
                    Acknowledged
                  </>
                ) : (
                  <>
                    <CircleCheck size={12} />
                    Acknowledge
                  </>
                )}
              </span>
              {!acknowledged && (
                <button
                  onClick={handleAcknowledge}
                  disabled={loading}
                  className="text-xs font-medium text-emerald-700 hover:text-emerald-900 underline"
                >
                  Acknowledge receipt
                </button>
              )}
            </div>
          </div>
        )}
        {(announcement.province ||
          announcement.district ||
          announcement.sector) && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-500 mb-2">
              Applicable to:
            </p>
            <div className="flex flex-wrap gap-1">
              {announcement.province && (
                <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-blue-50 text-blue-700 rounded-full">
                  <Building2 size={10} />
                  {announcement.province} Province
                </span>
              )}
              {announcement.district && (
                <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-amber-50 text-amber-700 rounded-full">
                  <MapPinned size={10} />
                  {announcement.district} District
                </span>
              )}
              {announcement.sector && (
                <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-emerald-50 text-emerald-700 rounded-full">
                  <Home size={10} />
                  {announcement.sector} Sector
                </span>
              )}
              {!announcement.province &&
                !announcement.district &&
                !announcement.sector && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-purple-50 text-purple-700 rounded-full">
                    <Globe size={10} />
                    National
                  </span>
                )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function Assistant({
  announce,
}: {
  announce?: (message: string) => void
}) {
  return (
    <div className="w-full min-h-[500px] h-[calc(100vh-8rem)] max-h-[850px] rounded-2xl overflow-hidden border border-slate-200/90 shadow-lg bg-[#F8FAF8]">
      <AIChat />
    </div>
  )
}

export {
  FarmerMarketPage,
  FarmerOrdersPage,
  FarmerMessagesPage,
  FarmerIssuesPage,
  FarmerVetVisitsPage,
}


export function FarmerSignOutPage() {
  useEffect(() => {
    let active = true
    const signOut = async () => {
      const token = localStorage.getItem("ahub_token")
      try {
        await removePushSubscriptionOnLogout()
        if (token) {
          await Promise.race([
            fetch(`${API_BASE_URL}/api/auth/logout`, {
              method: "POST",
              headers: { Authorization: `Bearer ${token}` },
            }),
            new Promise((resolve) => window.setTimeout(resolve, 2000)),
          ])
        }
      } catch {
        // Clear local credentials even when the API is temporarily unavailable.
      } finally {
        localStorage.removeItem("ahub_token")
        localStorage.removeItem("ahub_user")
        sessionStorage.clear()
        if (active) window.location.replace("/sign-in")
      }
    }

    void signOut()
    return () => {
      active = false
    }
  }, [])

  return (
    <main className="flex min-h-[60vh] items-center justify-center bg-slate-50 px-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 size-8 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
        <h1 className="text-lg font-bold text-slate-900">Signing you out</h1>
        <p className="mt-2 text-sm text-slate-600">Ending your session and returning you to sign in…</p>
      </div>
    </main>
  )
}

function AnnouncementsPanelLegacy({
  portal,
  announce,
}: {
  portal: string
  announce: (message: string) => void
}) {
  const [announcements, setAnnouncements] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [filters, setFilters] = useState({ status: "", search: "" })
  const [showCreate, setShowCreate] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    title: "",
    body: "",
    priority: "normal",
    status: "draft",
  })

  const canManage = ["sector", "district", "province", "rab"].includes(portal)
  const userLevel = getLevelForPortal(portal)

  const fetchAnnouncements = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        ...(filters.status && { status: filters.status }),
        ...(filters.search && { search: filters.search }),
      })
      const result = await operationsApi<{
        items: any[]
        total: number
        pages: number
      }>(`/announcements?${params}`)
      setAnnouncements(result.items || [])
      setTotalPages(result.pages || 1)
    } catch (error) {
      announce(
        error instanceof Error ? error.message : "Failed to load announcements",
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAnnouncements()
  }, [page, filters])

  const handleManage = async (action: string, id: string) => {
    try {
      let result
      switch (action) {
        case "publish":
          result = await operationsApi(`/announcements/${id}/publish`, "POST")
          break
        case "archive":
          result = await operationsApi(`/announcements/${id}/archive`, "POST")
          break
        case "restore":
          result = await operationsApi(`/announcements/${id}`, "PATCH", {
            status: "draft",
            archivedAt: null,
          })
          break
        case "edit":
          setEditingId(id)
          const announce = announcements.find((a) => a._id === id)
          if (announce) {
            setFormData({
              title: announce.title,
              body: announce.body,
              priority: announce.priority || "normal",
              status: announce.status,
            })
          }
          return
        case "delete":
          if (
            !window.confirm(
              "Are you sure you want to delete this announcement?",
            )
          )
            return
          result = await operationsApi(`/announcements/${id}`, "DELETE")
          break
      }
      announce("Announcement updated successfully")
      fetchAnnouncements()
      if (action === "edit") setEditingId(null)
    } catch (error) {
      announce(error instanceof Error ? error.message : "Action failed")
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim() || !formData.body.trim()) return
    try {
      if (editingId) {
        await operationsApi(`/announcements/${editingId}`, "PATCH", formData)
        announce("Announcement updated")
      } else {
        await operationsApi("/announcements", "POST", {
          ...formData,
          level: userLevel,
        })
        announce("Announcement created")
      }
      setShowCreate(false)
      setEditingId(null)
      setFormData({ title: "", body: "", priority: "normal", status: "draft" })
      fetchAnnouncements()
    } catch (error) {
      announce(error instanceof Error ? error.message : "Failed to save")
    }
  }

  const statusOptions = [
    { value: "", label: "All statuses" },
    { value: "published", label: "Published" },
    { value: "draft", label: "Draft" },
    { value: "archived", label: "Archived" },
  ]

  const isFarmerOrCustomer = portal === "farmer" || portal === "customer"

  if (isFarmerOrCustomer) {
    return (
      <div className="space-y-4">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="animate-pulse rounded-xl border border-slate-200 p-5"
              >
                <div className="h-5 bg-slate-200 rounded w-3/4 mb-3" />
                <div className="h-4 bg-slate-200 rounded w-1/2 mb-2" />
                <div className="h-4 bg-slate-200 rounded w-5/6" />
              </div>
            ))}
          </div>
        ) : announcements.length === 0 ? (
          <div className="text-center py-8">
            <Megaphone className="mx-auto h-12 w-12 text-slate-300" />
            <p className="mt-3 text-slate-500">
              No announcements for your region
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {announcements.map((announcement) => (
              <AnnouncementCard
                key={announcement._id}
                announcement={announcement}
                canManage={false}
                onManage={() => {}}
                showFull={true}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  const publishedCount = announcements.filter(
    (a) => a.status === "published",
  ).length
  const draftCount = announcements.filter((a) => a.status === "draft").length
  const urgentCount = announcements.filter(
    (a) => a.priority === "urgent",
  ).length

  return (
    <div className="space-y-6">
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-purple-50 text-purple-700">
              <Megaphone size={16} />
            </span>
            <div>
              <p className="text-xl font-black text-slate-900">
                {announcements.length}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Total Bulletins
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <Eye size={16} />
            </span>
            <div>
              <p className="text-xl font-black text-slate-900">
                {publishedCount}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Published & Live
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-slate-100 text-slate-700">
              <Type size={16} />
            </span>
            <div>
              <p className="text-xl font-black text-slate-900">{draftCount}</p>
              <p className="text-[11px] font-medium text-slate-500">
                Drafts Pending
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-rose-50 text-rose-700">
              <AlertTriangle size={16} />
            </span>
            <div>
              <p className="text-xl font-black text-slate-900">{urgentCount}</p>
              <p className="text-[11px] font-medium text-slate-500">
                Urgent Alerts
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setShowCreate(true)
              setEditingId(null)
              setFormData({
                title: "",
                body: "",
                priority: "normal",
                status: "draft",
                level: "",
              })
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-xs"
          >
            <Plus size={16} /> New Announcement
          </button>
          <div className="flex flex-wrap items-center gap-2 ml-2 border-l border-slate-200 pl-3">
            <select
              value={filters.status}
              onChange={(e) =>
                setFilters({ ...filters, status: e.target.value })
              }
              className={input + " text-sm w-auto"}
            >
              {statusOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <input
              type="search"
              placeholder="Search announcements…"
              value={filters.search}
              onChange={(e) =>
                setFilters({ ...filters, search: e.target.value, page: 1 })
              }
              className={input + " text-sm w-64"}
            />
          </div>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-50"
            >
              <ChevronLeft size={16} />
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages || loading}
              className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-50"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {(showCreate || editingId) && (
        <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h3 className="font-bold text-emerald-900">
                {editingId ? "Edit Announcement" : "Create New Announcement"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowCreate(false)
                  setEditingId(null)
                  setFormData({
                    title: "",
                    body: "",
                    priority: "normal",
                    status: "draft",
                    level: "",
                  })
                }}
                className="p-1 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-200"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                Title
                <input
                  required
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  className={input}
                  placeholder="Announcement title"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Your Scope
                <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-700">
                  <span className="font-medium">
                    {getLevelLabel(userLevel)}
                  </span>
                  <span className="text-slate-400">
                    · Auto-assigned based on your role
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Announcements you create will reach:{" "}
                  {getLevelLabel(userLevel)}
                </p>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Priority
                <select
                  name="priority"
                  value={formData.priority}
                  onChange={(e) =>
                    setFormData({ ...formData, priority: e.target.value })
                  }
                  className={input}
                >
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Status
                <select
                  name="status"
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value })
                  }
                  className={input}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </label>
            </div>
            <label className="block text-sm font-medium text-slate-700">
              Body (supports line breaks)
              <textarea
                name="body"
                required
                rows={6}
                value={formData.body}
                onChange={(e) =>
                  setFormData({ ...formData, body: e.target.value })
                }
                className={input}
                placeholder="Write your announcement here…"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowCreate(false)
                  setEditingId(null)
                  setFormData({
                    title: "",
                    body: "",
                    priority: "normal",
                    status: "draft",
                    level: "",
                  })
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 transition"
              >
                {editingId ? "Update" : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="animate-pulse rounded-xl border border-slate-200 p-5"
            >
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <div className="h-5 bg-slate-200 rounded w-3/4" />
                <div className="h-5 bg-slate-200 rounded w-20" />
              </div>
              <div className="h-4 bg-slate-200 rounded w-full mb-2" />
              <div className="h-4 bg-slate-200 rounded w-5/6" />
            </div>
          ))}
        </div>
      ) : announcements.length === 0 ? (
        <div className="text-center py-12">
          <Megaphone className="mx-auto h-14 w-14 text-slate-300" />
          <p className="mt-3 text-slate-500">No announcements found</p>
          <p className="mt-1 text-sm text-slate-400">
            Create your first announcement to get started
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((announcement) => (
            <AnnouncementCard
              key={announcement._id}
              announcement={announcement}
              canManage={true}
              onManage={handleManage}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function AnnouncementCardLegacy({
  announcement,
  canManage,
  onManage,
  showFull = false,
}: {
  announcement: any
  canManage: boolean
  onManage: (action: string, id: string) => void
  showFull?: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [seen, setSeen] = useState(false)
  const [acknowledged, setAcknowledged] = useState(false)
  const body = announcement.body || ""
  const isLong = body.length > 300
  const displayBody =
    showFull || expanded || !isLong ? body : body.slice(0, 300) + "…"
  const handleAction = async (action: string) => {
    setLoading(true)
    try {
      await onManage(action, announcement._id)
    } finally {
      setLoading(false)
    }
  }
  const relTime = formatRelativeTime(
    announcement.publishedAt || announcement.createdAt,
  )

  const handleSeen = async () => {
    if (seen) return
    try {
      await operationsApi(`/announcements/${announcement._id}/seen`, "POST")
      setSeen(true)
    } catch (e) {
      console.error("Failed to mark as seen", e)
    }
  }

  const handleAcknowledge = async () => {
    if (acknowledged) return
    try {
      await operationsApi(
        `/announcements/${announcement._id}/acknowledge`,
        "POST",
      )
      setAcknowledged(true)
      setSeen(true)
    } catch (e) {
      console.error("Failed to acknowledge", e)
    }
  }

  // Auto-mark as seen when expanded or showFull
  useEffect(() => {
    if ((expanded || showFull) && !seen) {
      handleSeen()
    }
  }, [expanded, showFull, seen])

  return (
    <div
      className={`rounded-2xl border transition-all ${
        announcement.priority === "urgent"
          ? "border-rose-300 bg-rose-50/30 ring-2 ring-rose-100"
          : "border-slate-200 bg-white hover:border-emerald-200 hover:shadow-md"
      }`}
    >
      <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <h3 className="font-bold text-slate-900 text-lg pr-2">
                {announcement.title}
              </h3>
              {getLevelBadge(announcement.level)}
              {getStatusBadge(announcement.status)}
              {announcement.priority !== "normal" &&
                getPriorityBadge(announcement.priority)}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              {announcement.authorId && (
                <span className="flex items-center gap-1">
                  <User size={12} />
                  {announcement.authorId.fullName || "Unknown"}
                  {announcement.authorId.portal && (
                    <span className="text-slate-300">·</span>
                  )}
                </span>
              )}
              {announcement.authorId?.portal && (
                <span className="text-xs font-medium uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  {announcement.authorId.portal}
                </span>
              )}
              {announcement.publishedAt && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-950 border border-emerald-100">
                  <Calendar size={12} className="text-emerald-700" />
                  <span>Published {formatDate(announcement.publishedAt)}</span>
                  {relTime && (
                    <span className="font-bold text-emerald-800 bg-emerald-200/60 px-1.5 py-0.5 rounded text-[11px]">
                      {relTime}
                    </span>
                  )}
                </span>
              )}
              {announcement.createdAt && !announcement.publishedAt && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                  <Calendar size={12} className="text-slate-400" />
                  <span>Created {formatDate(announcement.createdAt)}</span>
                  {relTime && (
                    <span className="font-bold text-slate-900 bg-slate-200 px-1.5 py-0.5 rounded text-[11px]">
                      {relTime}
                    </span>
                  )}
                </span>
              )}
            </div>
          </div>
          {canManage && (
            <div className="flex items-center gap-1">
              <div className="relative">
                <button
                  className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition"
                  aria-label="More actions"
                >
                  <MoreHorizontal size={18} />
                </button>
                <div className="absolute right-0 top-full mt-1 min-w-40 rounded-xl border border-slate-200 bg-white p-1 shadow-lg opacity-0 invisible group-data-[open=true]:opacity-100 group-data-[open=true]:visible transition-all z-20">
                  {announcement.status === "draft" && (
                    <button
                      onClick={() => handleAction("publish")}
                      disabled={loading}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-emerald-700 hover:bg-emerald-50 rounded-lg"
                    >
                      <Eye size={14} /> Publish
                    </button>
                  )}
                  {announcement.status === "published" && (
                    <button
                      onClick={() => handleAction("archive")}
                      disabled={loading}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-amber-700 hover:bg-amber-50 rounded-lg"
                    >
                      <Archive size={14} /> Archive
                    </button>
                  )}
                  {announcement.status === "archived" && (
                    <button
                      onClick={() => handleAction("restore")}
                      disabled={loading}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg"
                    >
                      <RotateCcw size={14} /> Restore
                    </button>
                  )}
                  <button
                    onClick={() => handleAction("edit")}
                    disabled={loading}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-blue-700 hover:bg-blue-50 rounded-lg"
                  >
                    <Edit size={14} /> Edit
                  </button>
                  <button
                    onClick={() => handleAction("delete")}
                    disabled={loading}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-rose-700 hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="prose prose-sm max-w-none text-slate-700 leading-relaxed">
          <p className="whitespace-pre-wrap">{displayBody}</p>
        </div>
        {isLong && !showFull && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:text-emerald-900"
          >
            {expanded ? (
              <>
                Show less <ChevronUp size={14} />
              </>
            ) : (
              <>
                Read more <ChevronDown size={14} />
              </>
            )}
          </button>
        )}
        {!canManage && announcement.status === "published" && (
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-medium flex items-center gap-1 ${
                  seen ? "text-emerald-700" : "text-slate-500"
                }`}
              >
                {seen ? (
                  <>
                    <CircleCheck size={12} className="text-emerald-600" />
                    Seen
                  </>
                ) : (
                  <>
                    <Bell size={12} />
                    Mark as seen
                  </>
                )}
              </span>
              {!seen && (
                <button
                  onClick={handleSeen}
                  disabled={loading}
                  className="text-xs font-medium text-emerald-700 hover:text-emerald-900 underline"
                >
                  Click to mark seen
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-medium flex items-center gap-1 ${
                  acknowledged ? "text-emerald-700" : "text-slate-500"
                }`}
              >
                {acknowledged ? (
                  <>
                    <CheckCircle2 size={12} className="text-emerald-600" />
                    Acknowledged
                  </>
                ) : (
                  <>
                    <CircleCheck size={12} />
                    Acknowledge
                  </>
                )}
              </span>
              {!acknowledged && (
                <button
                  onClick={handleAcknowledge}
                  disabled={loading}
                  className="text-xs font-medium text-emerald-700 hover:text-emerald-900 underline"
                >
                  Acknowledge receipt
                </button>
              )}
            </div>
          </div>
        )}
        {(announcement.province ||
          announcement.district ||
          announcement.sector) && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-500 mb-2">
              Applicable to:
            </p>
            <div className="flex flex-wrap gap-1">
              {announcement.province && (
                <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-blue-50 text-blue-700 rounded-full">
                  <Building2 size={10} />
                  {announcement.province} Province
                </span>
              )}
              {announcement.district && (
                <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-amber-50 text-amber-700 rounded-full">
                  <MapPinned size={10} />
                  {announcement.district} District
                </span>
              )}
              {announcement.sector && (
                <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-emerald-50 text-emerald-700 rounded-full">
                  <Home size={10} />
                  {announcement.sector} Sector
                </span>
              )}
              {!announcement.province &&
                !announcement.district &&
                !announcement.sector && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-purple-50 text-purple-700 rounded-full">
                    <Globe size={10} />
                    National
                  </span>
                )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

