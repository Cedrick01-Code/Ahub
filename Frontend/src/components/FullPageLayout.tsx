import React, { ReactNode, useState } from "react"
import { Navbar } from "../components/Navbar"
import { ToastProvider } from "../lib/announce"
import { Link, useNavigate } from "react-router-dom"
import {
  MapPinned,
  Sparkles,
  GraduationCap,
  ClipboardCheck,
  Package,
  MessageSquare,
  CircleAlert,
  Stethoscope,
  Megaphone,
  BookOpen,
  CloudSun,
  ShoppingCart,
  Sprout,
  ChevronRight,
  X,
  LayoutDashboard,
  Search,
  LogOut,
} from "lucide-react"

interface FullPageLayoutProps {
  children: ReactNode
  title: string
  subtitle: string
  activeHref: string
  onBack?: () => void
}

const navGroups = [
  {
    label: "Farm management",
    items: [
      { href: "/farmer/plots", label: "My Farm", icon: MapPinned },
      { href: "/farmer/tasks", label: "Farm Tasks", icon: ClipboardCheck },
      { href: "/farmer/weather", label: "Weather", icon: CloudSun },
    ],
  },
  {
    label: "Business",
    items: [
      { href: "/farmer/market", label: "Marketplace", icon: Package },
      { href: "/farmer/orders", label: "Orders", icon: ShoppingCart },
      { href: "/farmer/messages", label: "Messages", icon: MessageSquare },
    ],
  },
  {
    label: "Support & learning",
    items: [
      { href: "/farmer/vet-visits", label: "Veterinary Visits", icon: Stethoscope },
      { href: "/farmer/issues", label: "Report an Issue", icon: CircleAlert },
      { href: "/farmer/updates", label: "Updates", icon: Megaphone },
      { href: "/farmer/guide-me", label: "Guide Me", icon: Sparkles },
      { href: "/farmer/courses", label: "Courses", icon: GraduationCap },
      { href: "/farmer/ai-assistant", label: "AI Assistant", icon: BookOpen },
      { href: "/farmer/sign-out", label: "Sign Out", icon: LogOut },
    ],
  },
]

const allNavItems = navGroups.flatMap((group) => group.items)
const mobileNavItems = [
  allNavItems.find((item) => item.href === "/farmer/plots")!,
  allNavItems.find((item) => item.href === "/farmer/tasks")!,
  allNavItems.find((item) => item.href === "/farmer/market")!,
  allNavItems.find((item) => item.href === "/farmer/orders")!,
]

export function FullPageLayout({
  children,
  title,
  subtitle,
  activeHref,
  onBack,
}: FullPageLayoutProps) {
  const [moreOpen, setMoreOpen] = useState(false)
  const [navSearch, setNavSearch] = useState("")
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({})
  const navigate = useNavigate()

  const closeMore = () => setMoreOpen(false)
  const goToOverview = () => {
    onBack?.()
    navigate("/farmer/plots")
  }

  return (
    <ToastProvider>
      <div className="min-h-screen bg-[#F5F8F5] pb-20 text-slate-900 sm:pb-8">
        <Navbar onNavigate={navigate} hidePublicLinks showNotifications />

        <div className="mx-auto grid w-full max-w-[1600px] grid-cols-1 gap-5 px-3 sm:px-5 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-7 lg:px-7">
          {/* Persistent desktop navigation */}
          <aside className="sticky top-5 hidden h-[calc(100vh-2.5rem)] flex-col self-start rounded-2xl border border-[#E1EAE2] bg-white p-4 shadow-sm lg:flex">
            <div className="mb-5 rounded-xl bg-[#F0F7F0] p-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#174B35]">
                <span className="grid size-9 place-items-center rounded-xl bg-[#176B45] text-white">
                  <Sprout size={19} />
                </span>
                Farmer workspace
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Manage your farm, business and agricultural support in one place.
              </p>
            </div>

            <nav aria-label="Farmer workspace navigation" className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
              <label className="mb-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-100">
                <Search size={16} className="shrink-0 text-slate-400" />
                <input
                  value={navSearch}
                  onChange={(event) => setNavSearch(event.target.value)}
                  placeholder="Find a farm tool..."
                  aria-label="Search farmer navigation"
                  className="min-w-0 w-full bg-transparent text-xs font-medium text-slate-700 outline-none placeholder:text-slate-400"
                />
                {navSearch && <button type="button" onClick={() => setNavSearch("")} aria-label="Clear navigation search" className="text-slate-400 hover:text-slate-700">×</button>}
              </label>
              {navGroups.map((group) => {
                const visibleItems = group.items.filter((item) =>
                  item.label.toLowerCase().includes(navSearch.toLowerCase())
                )
                if (!visibleItems.length) return null
                const collapsed = collapsedGroups[group.label] && !navSearch
                return (
                <section key={group.label}>
                  <button
                    type="button"
                    onClick={() => setCollapsedGroups((current) => ({ ...current, [group.label]: !current[group.label] }))}
                    aria-expanded={!collapsed}
                    className="mb-2 flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-[10px] font-extrabold uppercase tracking-[0.13em] text-slate-400 hover:bg-slate-50 hover:text-slate-600"
                  >
                    {group.label}
                    <ChevronRight size={13} className={collapsed ? "" : "rotate-90 transition-transform"} />
                  </button>
                  {!collapsed && <div className="space-y-1">
                    {visibleItems.map(({ href, label, icon: Icon }) => {
                      const active = href === activeHref
                      return (
                        <Link
                          key={href}
                          to={href}
                          aria-current={active ? "page" : undefined}
                          className={active
                            ? "group flex min-h-10 items-center gap-3 rounded-xl bg-[#EAF4EC] px-3 py-2 text-sm font-bold text-[#176B45] ring-1 ring-inset ring-[#D7E9DA]"
                            : "group flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-[#176B45]"}
                        >
                          <Icon size={17} className={active ? "shrink-0 text-[#176B45]" : "shrink-0 text-slate-400 group-hover:text-[#176B45]"} />
                          <span className="min-w-0 flex-1 truncate">{label}</span>
                          {active && <ChevronRight size={15} />}
                        </Link>
                      )
                    })}
                  </div>}
                </section>
              )})}
              {!navGroups.some((group) => group.items.some((item) => item.label.toLowerCase().includes(navSearch.toLowerCase()))) && (
                <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">No tools match “{navSearch}”.</p>
              )}
            </nav>

            <button
              type="button"
              onClick={goToOverview}
              className="mt-4 flex min-h-11 items-center gap-2 rounded-xl border border-[#E1EAE2] px-3 text-sm font-semibold text-slate-600 transition hover:border-[#B9D7C0] hover:bg-[#F5FAF5] hover:text-[#176B45]"
            >
              <LayoutDashboard size={17} />
              Farmer overview
            </button>
          </aside>

          {/* Page content */}
          <div className="min-w-0 py-3 sm:py-5 lg:py-6">
            <header className="mb-5 flex flex-col gap-3 border-b border-[#E3EAE4] pb-5 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#39805A]">
                  <Sprout size={14} />
                  AHub / Farmer workspace
                </div>
                <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-[#173B2C] sm:text-3xl">
                  {title}
                </h1>
                <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-500">
                  {subtitle}
                </p>
              </div>
              <div className="hidden shrink-0 items-center gap-2 rounded-full border border-[#DDE9DF] bg-white px-3 py-1.5 text-xs font-semibold text-[#34724D] sm:inline-flex">
                <span className="size-2 rounded-full bg-emerald-500" />
                Farmer workspace
              </div>
            </header>

            <main className="farmer-portal-content min-w-0">
              {children}
            </main>
          </div>
        </div>

        {/* Compact mobile navigation */}
        <nav
          aria-label="Farmer quick navigation"
          className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white/95 px-2 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,45,30,0.08)] backdrop-blur-xl lg:hidden"
        >
          {mobileNavItems.map(({ href, label, icon: Icon }) => {
            const active = href === activeHref
            const shortLabel = href === "/farmer/plots" ? "My Farm" : label
            return (
              <Link
                key={href}
                to={href}
                aria-current={active ? "page" : undefined}
                className={active
                  ? "flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-extrabold text-[#176B45]"
                  : "flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-semibold text-slate-500"}
              >
                <Icon size={19} />
                <span className="max-w-full truncate">{shortLabel}</span>
              </Link>
            )
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            aria-label="More farmer pages"
            className="flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-semibold text-slate-500"
          >
            <span className="text-lg leading-none">•••</span>
            <span>More</span>
          </button>
        </nav>

        {moreOpen && (
          <div
            className="fixed inset-0 z-[60] flex items-end bg-slate-950/45 backdrop-blur-sm lg:hidden"
            onClick={closeMore}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-label="All farmer pages"
              className="max-h-[82dvh] w-full overflow-y-auto rounded-t-3xl border-t border-white/70 bg-white p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-200" />
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#173B2C]">All farmer tools</h2>
                  <p className="mt-0.5 text-xs text-slate-500">Everything you need to manage your farm</p>
                </div>
                <button
                  type="button"
                  onClick={closeMore}
                  aria-label="Close farmer navigation"
                  className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"
                >
                  <X size={19} />
                </button>
              </div>
              <label className="mb-4 flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3">
                <Search size={16} className="text-slate-400" />
                <input value={navSearch} onChange={(event) => setNavSearch(event.target.value)} placeholder="Search farmer tools..." aria-label="Search farmer tools" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" />
                {navSearch && <button type="button" onClick={() => setNavSearch("")} aria-label="Clear search" className="text-slate-400">×</button>}
              </label>
              <div className="space-y-5">
                {navGroups.map((group) => {
                  const visibleItems = group.items.filter((item) => item.label.toLowerCase().includes(navSearch.toLowerCase()))
                  if (!visibleItems.length) return null
                  return (
                  <section key={group.label}>
                    <h3 className="mb-2 px-1 text-[10px] font-extrabold uppercase tracking-[0.13em] text-slate-400">
                      {group.label}
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      {visibleItems.map(({ href, label, icon: Icon }) => (
                        <Link
                          key={href}
                          to={href}
                          onClick={closeMore}
                          className={href === activeHref
                            ? "flex min-h-14 items-center gap-2 rounded-xl border border-[#CDE2D1] bg-[#EFF7F0] p-3 text-sm font-bold text-[#176B45]"
                            : "flex min-h-14 items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"}
                        >
                          <Icon size={18} className="shrink-0" />
                          <span className="min-w-0 leading-tight">{label}</span>
                        </Link>
                      ))}
                    </div>
                  </section>
                )})}
                {!navGroups.some((group) => group.items.some((item) => item.label.toLowerCase().includes(navSearch.toLowerCase()))) && <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">No farmer tools match “{navSearch}”.</p>}
              </div>
            </section>
          </div>
        )}
      </div>
    </ToastProvider>
  )
}
