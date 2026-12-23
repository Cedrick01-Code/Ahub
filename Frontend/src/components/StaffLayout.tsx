import React, { useState, useMemo, useEffect } from "react"
import { Outlet, useLocation, useNavigate, Link } from "react-router-dom"
import {
  Activity,
  Users,
  ClipboardCheck,
  Stethoscope,
  CircleAlert,
  CloudSun,
  TrendingUp,
  BookOpen,
  Megaphone,
  Sprout,
  ChevronDown,
  ShieldCheck,
  Menu,
  X,
  Search,
  LogOut,
  Home,
  User,
  FileClock,
  ShieldAlert,
  Siren,
  LockKeyhole,
  Monitor,
  Fingerprint,
  Server,
  Bell,
  FileBarChart,
  Settings,
  UserRoundCheck,
} from "lucide-react"
import { NotificationBell } from "./NotificationBell"
import { ToastProvider, useAnnounce } from "../lib/announce"
import { API_BASE_URL } from "../lib/apiBase"

interface StaffLayoutProps {
  portal: "sector" | "district" | "province" | "rab" | "nsg"
}

const roles: Record<string, string> = {
  sector: "Sector Veterinary Portal",
  district: "District Veterinary Office",
  province: "Province Veterinary Office",
  rab: "RAB Admin Portal",
  nsg: "NSG Security Portal",
}

interface NavItem {
  label: string
  path: string
  icon: React.ElementType
}

const portalNavItems: Record<string, NavItem[]> = {
  sector: [
    { label: "Overview", path: "/sector/overview", icon: Activity },
    { label: "Farmers", path: "/sector/farmers", icon: Users },
    { label: "Tasks", path: "/sector/tasks", icon: ClipboardCheck },
    { label: "Vet Requests", path: "/sector/vet-requests", icon: Stethoscope },
    { label: "Problems", path: "/sector/problems", icon: CircleAlert },
    { label: "Weather", path: "/sector/weather", icon: CloudSun },
    { label: "Rankings", path: "/sector/rankings", icon: TrendingUp },
    { label: "Learning", path: "/sector/learning", icon: BookOpen },
    { label: "Announcements", path: "/sector/announcements", icon: Megaphone },
  ],
  district: [
    { label: "Overview", path: "/district/overview", icon: Activity },
    { label: "Farmers", path: "/district/farmers", icon: Users },
    {
      label: "Crops & Livestock",
      path: "/district/crops-livestock",
      icon: Sprout,
    },
    { label: "Tasks", path: "/district/tasks", icon: ClipboardCheck },
    { label: "Problems", path: "/district/problems", icon: CircleAlert },
    { label: "Weather", path: "/district/weather", icon: CloudSun },
    { label: "Rankings", path: "/district/rankings", icon: TrendingUp },
    { label: "Notes & Exams", path: "/district/learning", icon: BookOpen },
    {
      label: "Announcements",
      path: "/district/announcements",
      icon: Megaphone,
    },
    {
      label: "Account Requests",
      path: "/district/account-requests",
      icon: Users,
    },
  ],
  province: [
    { label: "Overview", path: "/province/overview", icon: Activity },
    { label: "Farmers", path: "/province/farmers", icon: Users },
    {
      label: "Crops & Livestock",
      path: "/province/crops-livestock",
      icon: Sprout,
    },
    { label: "Problems", path: "/province/problems", icon: CircleAlert },
    { label: "Weather", path: "/province/weather", icon: CloudSun },
    { label: "Rankings", path: "/province/rankings", icon: TrendingUp },
    { label: "Notes & Exams", path: "/province/learning", icon: BookOpen },
    { label: "Exam Results", path: "/province/exam-results", icon: BookOpen },
    {
      label: "Announcements",
      path: "/province/announcements",
      icon: Megaphone,
    },
    {
      label: "Account Requests",
      path: "/province/account-requests",
      icon: Users,
    },
  ],
  rab: [
    { label: "Overview", path: "/rab/overview", icon: Activity },
    { label: "Farmers", path: "/rab/farmers", icon: Users },
    { label: "Crops & Livestock", path: "/rab/crops-livestock", icon: Sprout },
    { label: "Problems", path: "/rab/problems", icon: CircleAlert },
    { label: "Weather", path: "/rab/weather", icon: CloudSun },
    { label: "Rankings", path: "/rab/rankings", icon: TrendingUp },
    { label: "Exam Results", path: "/rab/exam-results", icon: BookOpen },
    { label: "Announcements", path: "/rab/announcements", icon: Megaphone },
    { label: "Course Review", path: "/rab/course-review", icon: BookOpen },
    { label: "Exam Review Desk", path: "/rab/learning", icon: BookOpen },
    { label: "Account Requests", path: "/rab/account-requests", icon: Users },
  ],
  nsg: [
    { label: "Overview", path: "/nsg/overview", icon: Activity },
    { label: "Authorization", path: "/nsg/authorization", icon: UserRoundCheck },
    { label: "Security Events", path: "/nsg/events", icon: ShieldAlert },
    { label: "Incidents", path: "/nsg/incidents", icon: Siren },
    { label: "Audit Logs", path: "/nsg/audit-logs", icon: FileClock },
    { label: "Access Control", path: "/nsg/access-control", icon: LockKeyhole },
    { label: "Sessions", path: "/nsg/sessions", icon: Monitor },
    { label: "Authentication", path: "/nsg/authentication", icon: Fingerprint },
    { label: "System Health", path: "/nsg/system-health", icon: Server },
    { label: "Alerts", path: "/nsg/alerts", icon: Bell },
    { label: "Reports", path: "/nsg/reports", icon: FileBarChart },
    { label: "Settings", path: "/nsg/settings", icon: Settings },
  ],
}

function GlobalSearch({ portal }: { portal: string }) {
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  const topics = useMemo(
    () => portal === "nsg" ? [
      { path: "/nsg/overview", title: "Security overview", keywords: "dashboard posture security operations" },
      { path: "/nsg/authorization", title: "Account authorization", keywords: "RAB admin approvals privileged accounts" },
      { path: "/nsg/events", title: "Security events", keywords: "threat monitoring login suspicious events" },
      { path: "/nsg/incidents", title: "Incident management", keywords: "investigate response evidence case" },
      { path: "/nsg/audit-logs", title: "Audit logs", keywords: "audit trail history accountability" },
      { path: "/nsg/access-control", title: "Access control", keywords: "roles permissions user accounts" },
      { path: "/nsg/sessions", title: "Session management", keywords: "devices revoke logout sessions" },
      { path: "/nsg/authentication", title: "Authentication security", keywords: "MFA password failed login lockout" },
      { path: "/nsg/system-health", title: "System health", keywords: "API database backups background jobs" },
      { path: "/nsg/alerts", title: "Security alerts", keywords: "notifications critical warning" },
      { path: "/nsg/reports", title: "Reports and compliance", keywords: "export compliance report" },
      { path: "/nsg/settings", title: "Security policies", keywords: "policy configuration settings" },
    ] : [
      { path: `/${portal}/announcements`, title: "Regional Announcements & Bulletins", keywords: "announcement news update bulletin alert notice" },
      { path: `/${portal}/learning`, title: "Agricultural Courses & Learning Desk", keywords: "course learning quiz exam lesson education rab" },
      { path: `/${portal}/tasks`, title: "Daily Field Tasks & Submissions", keywords: "task work daily field assignment grade" },
      { path: `/${portal}/vet-requests`, title: "Veterinary Visit Requests", keywords: "vet animal livestock disease doctor visit" },
      { path: `/${portal}/weather`, title: "Weather & Sector Forecast", keywords: "weather rain temperature forecast climate" },
      { path: `/${portal}/problems`, title: "Reported Farm Issues & Outbreaks", keywords: "problem issue pest disease report infestation" },
      { path: `/${portal}/farmers`, title: "Farmers Directory & Jurisdiction", keywords: "farmer list user sector district account" },
    ],
    [portal],
  )

  const results = useMemo(() => {
    if (!query.trim()) return []
    const q = query.toLowerCase()
    return topics.filter(
      (t) => t.title.toLowerCase().includes(q) || t.keywords.includes(q),
    )
  }, [query, topics])

  return (
    <div className="relative mb-4 w-full">
      <div className="flex items-center rounded-2xl border border-slate-200 bg-white shadow-xs focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-100 transition">
        <span className="pl-4 text-slate-400">
          <Search size={18} />
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search portal (courses, tasks, vet requests, weather, farmers)..."
          className="w-full bg-transparent px-3.5 py-3 text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
        {query && (
          <button
            onClick={() => {
              setQuery("")
              setOpen(false)
            }}
            className="pr-4 text-slate-400 hover:text-slate-600 p-2 min-h-[44px] flex items-center justify-center"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {open && query.trim() !== "" && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl max-h-72 overflow-y-auto">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 pb-2 border-b border-slate-100">
            Search Results ({results.length})
          </p>
          {results.length === 0 ? (
            <p className="p-4 text-center text-xs text-slate-500">
              No matching pages found for "{query}".
            </p>
          ) : (
            <div className="mt-1 space-y-1">
              {results.map((res) => (
                <button
                  key={res.path}
                  onClick={() => {
                    navigate(res.path)
                    setOpen(false)
                    setQuery("")
                  }}
                  className="w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs text-slate-800 hover:bg-emerald-50 hover:text-emerald-950 transition min-h-[44px]"
                >
                  <span className="font-bold">{res.title}</span>
                  <span className="text-[10px] text-emerald-700 font-semibold uppercase bg-emerald-100/60 px-2 py-0.5 rounded-full">
                    Open →
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function StaffLayoutContent({ portal }: StaffLayoutProps) {
  const [profileOpen, setProfileOpen] = useState(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { announce } = useAnnounce()

  useEffect(() => {
    let currentUser: { portal?: string } | null = null
    try {
      const stored = localStorage.getItem("ahub_user")
      currentUser = stored ? JSON.parse(stored) : null
    } catch {
      currentUser = null
    }
    if (!localStorage.getItem("ahub_token") || !currentUser?.portal) {
      navigate("/get-started", { replace: true })
      return
    }
    if (currentUser.portal !== portal) {
      const destination = currentUser.portal === "farmer"
        ? "/farmer"
        : currentUser.portal === "customer"
          ? "/customer/browse"
          : ["nsg", "rab", "province", "district", "sector"].includes(currentUser.portal)
            ? `/${currentUser.portal}/overview`
            : "/get-started"
      navigate(destination, { replace: true })
    }
  }, [portal, navigate])

  const navItems = portalNavItems[portal] || []

  const signOut = () => {
    const token = localStorage.getItem("ahub_token")
    if (token) {
      void fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => undefined)
    }
    localStorage.removeItem("ahub_token")
    localStorage.removeItem("ahub_user")
    const loginPath: Record<string, string> = {
      sector: "/sector-vet",
      district: "/district-vet",
      province: "/province-vet",
      rab: "/login/RAB@aDmin",
      nsg: "/NSGtopsec",
    }
    navigate(loginPath[portal] || "/sign-in", { replace: true })
  }

  const isCurrent = (path: string) => {
    return (
      location.pathname === path || location.pathname.startsWith(path + "/")
    )
  }

  return (
    <div className="portal-shell min-h-screen px-2 sm:px-6 py-3 sm:py-8 text-slate-800 pb-20 sm:pb-8">
      <div className="mx-auto max-w-7xl">
        {/* Header Hero Banner */}
        <header className="portal-hero mb-4 sm:mb-6 overflow-hidden rounded-2xl sm:rounded-[2rem] p-4 sm:p-8 text-white shadow-xl">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-4">
              <button
                className="lg:hidden p-2 rounded-xl bg-white/10 hover:bg-white/20 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
                onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)}
                aria-label="Toggle Navigation Drawer"
              >
                <Menu size={22} />
              </button>

              <span className="grid size-10 sm:size-14 place-items-center rounded-xl sm:rounded-2xl bg-[#C6F52D]/20 border border-[#C6F52D]/40 text-[#C6F52D]">
                <Sprout size={22} className="sm:hidden" />
                <Sprout size={27} className="hidden sm:block" />
              </span>
              <div>
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#C6F52D]">
                  AGRICULTURE HUB <span className="mx-1 text-white/40">/</span>{" "}
                  PORTAL
                </p>
                <h1 className="mt-0.5 font-[Manrope] text-lg sm:text-3xl font-extrabold text-white leading-tight">
                  {roles[portal] || "AHub Official Portal"}
                </h1>
                <p className="hidden sm:block mt-1 text-xs sm:text-sm text-slate-200">
                  Your regional field operations, approvals, and performance
                  metrics.
                </p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2">
              <NotificationBell announce={announce} />
              <div className="relative">
                <button
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs sm:text-sm font-semibold transition hover:bg-[#C6F52D] hover:text-[#07170F] min-h-[44px]"
                  aria-expanded={profileOpen}
                  onClick={() => setProfileOpen((v) => !v)}
                >
                  <User size={16} />
                  <span className="hidden sm:inline">Account</span>
                  <ChevronDown size={14} />
                </button>
                {profileOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-44 rounded-xl border border-slate-200 bg-white p-2 text-slate-700 shadow-xl">
                    <button
                      className="w-full rounded-lg px-3 py-2.5 text-left text-xs sm:text-sm font-semibold text-rose-700 hover:bg-rose-50 flex items-center gap-2"
                      onClick={signOut}
                    >
                      <LogOut size={16} />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
              <button
                className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs sm:text-sm font-semibold transition hover:bg-[#C6F52D] hover:text-[#07170F] min-h-[44px]"
                onClick={() => navigate("/get-started")}
              >
                Switch role
              </button>
            </div>
          </div>

          <div className="relative z-10 mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-white/15 pt-3 text-[11px] sm:text-xs text-slate-200">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#C6F52D] shadow-[0_0_12px_#C6F52D] animate-pulse" />
              Live System Active
            </span>
            <span className="hidden sm:inline">Secure role-based access</span>
            <span className="ml-auto inline-flex items-center gap-1 font-medium text-[#C6F52D]">
              <ShieldCheck size={14} />
              AHub Official Desk
            </span>
          </div>
        </header>

        {/* Global Search */}
        <GlobalSearch portal={portal} />

        {/* Desktop & Mobile Scrollable Horizontal Navigation Bar */}
        <div className="mb-2 flex items-center justify-between gap-3 px-1">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">Workspace navigation</p>
            <p className="mt-0.5 text-xs text-slate-500">Open a tool or search across this portal.</p>
          </div>
          <span className="hidden rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-800 sm:inline-flex">{navItems.length} tools</span>
        </div>
        <nav
          aria-label="Portal Navigation"
          className="portal-nav sticky top-2 z-30 mb-5 flex gap-1.5 sm:gap-2 overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 sm:p-2 shadow-md backdrop-blur-md no-scrollbar"
        >
          {navItems.map(({ label, path, icon: Icon }) => {
            const active = isCurrent(path)
            return (
              <Link
                key={path}
                to={path}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg sm:rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold transition focus:outline-none min-h-[44px] ${
                  active
                    ? "bg-[#C6F52D] text-[#07170F] shadow-sm"
                    : "text-slate-600 hover:bg-[#C6F52D]/15 hover:text-emerald-950"
                }`}
              >
                <Icon size={16} />
                <span>{label}</span>
              </Link>
            )
          })}
        </nav>

        {/* Slide-out Mobile Navigation Drawer */}
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
              onClick={() => setMobileDrawerOpen(false)}
            />
            <div className="relative w-4/5 max-w-xs bg-white h-full shadow-2xl flex flex-col z-10 p-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
                    <Sprout size={20} />
                  </span>
                  <span className="font-bold text-slate-900 text-sm">
                    Navigation
                  </span>
                </div>
                <button
                  onClick={() => setMobileDrawerOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-1">
                {navItems.map(({ label, path, icon: Icon }) => {
                  const active = isCurrent(path)
                  return (
                    <Link
                      key={path}
                      to={path}
                      onClick={() => setMobileDrawerOpen(false)}
                      className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-bold transition min-h-[44px] ${
                        active
                          ? "bg-[#0D2A1C] text-[#C6F52D]"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <Icon size={18} />
                      {label}
                    </Link>
                  )
                })}
              </div>

              <div className="border-t border-slate-100 pt-3 mt-auto">
                <button
                  onClick={signOut}
                  className="w-full flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-bold text-rose-600 hover:bg-rose-50 transition min-h-[44px]"
                >
                  <LogOut size={18} />
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Page Content Rendered via Outlet */}
        <main className="w-full min-w-0">
          <Outlet />
        </main>
      </div>

      {/* Mobile Sticky Quick Navigation Bar at Bottom */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 border-t border-slate-200 px-3 py-2 flex justify-around items-center backdrop-blur-md shadow-lg">
        {navItems.slice(0, 4).map(({ label, path, icon: Icon }) => {
          const active = isCurrent(path)
          return (
            <Link
              key={path}
              to={path}
              className={`flex flex-col items-center justify-center px-2 py-1 rounded-xl transition text-[10px] font-bold min-h-[44px] min-w-[50px] ${
                active
                  ? "text-emerald-700 font-extrabold"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Icon
                size={20}
                className={active ? "text-emerald-700" : "text-slate-500"}
              />
              <span className="truncate max-w-[64px]">{label}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function StaffLayout({ portal }: StaffLayoutProps) {
  return (
    <ToastProvider>
      <StaffLayoutContent portal={portal} />
    </ToastProvider>
  )
}
