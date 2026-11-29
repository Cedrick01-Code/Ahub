import React, { ReactNode, useState } from "react"
import { Navbar } from "../components/Navbar"
import { ToastProvider } from "../lib/announce"
import { Link } from "react-router-dom"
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
  ArrowLeft,
  ShoppingCart,
} from "lucide-react"

interface FullPageLayoutProps {
  children: ReactNode
  title: string
  subtitle: string
  activeHref: string
  onBack?: () => void
}

const navItems = [
  { href: "/farmer/weather", label: "Weather", icon: CloudSun },
  { href: "/farmer/plots", label: "Plots", icon: MapPinned },
  { href: "/farmer/guide-me", label: "Guide Me", icon: Sparkles },
  { href: "/farmer/tasks", label: "Tasks", icon: ClipboardCheck },
  { href: "/farmer/market", label: "Market", icon: Package },
  { href: "/farmer/orders", label: "Orders", icon: ShoppingCart },
  { href: "/farmer/messages", label: "Messages", icon: MessageSquare },
  { href: "/farmer/issues", label: "Issues", icon: CircleAlert },
  { href: "/farmer/vet-visits", label: "Vet Visits", icon: Stethoscope },
  { href: "/farmer/updates", label: "Updates", icon: Megaphone },
  { href: "/farmer/ai-assistant", label: "AI Assistant", icon: BookOpen },
  { href: "/farmer/courses", label: "Courses", icon: GraduationCap },
]

export function FullPageLayout({
  children,
  title,
  subtitle,
  activeHref,
  onBack,
}: FullPageLayoutProps) {
  const [moreOpen, setMoreOpen] = useState(false)
  const mobileNavItems = navItems.filter(({ href }) =>
    ["/farmer/plots", "/farmer/tasks", "/farmer/market", "/farmer/orders"].includes(href),
  )

  return (
    <ToastProvider>
      <div className="min-h-screen bg-slate-50 pb-16 sm:pb-6">
        <Navbar onNavigate={() => {}} hidePublicLinks />

        {/* Sticky Top Horizontal Navigation Bar */}
        <nav className="bg-white border-b border-slate-200 px-2 sm:px-6 py-2 sm:py-3 sticky top-0 z-40 shadow-xs">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 sm:pb-2 no-scrollbar">
              {navItems.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  to={href}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition min-h-[44px] ${
                    href === activeHref
                      ? "bg-[#C6F52D] text-[#07170F] shadow-xs"
                      : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  }`}
                >
                  <Icon size={16} />
                  <span>{label}</span>
                </Link>
              ))}
              <Link
                to="/farmer/plots"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 whitespace-nowrap transition min-h-[44px]"
              >
                <ArrowLeft size={16} />
                <span>Overview</span>
              </Link>
            </div>
          </div>
        </nav>

        {/* Page Header */}
        <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-4">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
                  {title}
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  {subtitle}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="farmer-portal-content max-w-7xl mx-auto min-w-0 px-3 sm:px-6 py-4 sm:py-6">
          {children}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav aria-label="Farmer quick navigation" className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 border-t border-slate-200 px-2 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))] flex justify-around items-center backdrop-blur-md shadow-lg">
          {mobileNavItems.map(({ href, label, icon: Icon }) => {
            const active = href === activeHref
            const shortLabel = href === "/farmer/plots" ? "My Farm" : label
            return (
              <Link key={href} to={href} className={active ? "flex flex-col items-center justify-center gap-1 px-2 py-1 rounded-xl text-[10px] font-extrabold min-h-[48px] min-w-0 flex-1 text-emerald-700" : "flex flex-col items-center justify-center gap-1 px-2 py-1 rounded-xl text-[10px] font-bold min-h-[48px] min-w-0 flex-1 text-slate-500"}>
                <Icon size={19} />
                <span className="truncate max-w-full">{shortLabel}</span>
              </Link>
            )
          })}
          <button type="button" onClick={() => setMoreOpen((open) => !open)} aria-expanded={moreOpen} aria-label="More farmer pages" className="flex flex-col items-center justify-center gap-1 px-2 py-1 rounded-xl text-[10px] font-bold min-h-[48px] min-w-0 flex-1 text-slate-600">
            <span className="text-lg leading-none">•••</span>
            <span>More</span>
          </button>
        </nav>

        {moreOpen && (
          <div className="sm:hidden fixed inset-0 z-[60] flex items-end bg-slate-950/45 backdrop-blur-sm" onClick={() => setMoreOpen(false)}>
            <section role="dialog" aria-modal="true" aria-label="All farmer pages" className="w-full max-h-[78vh] overflow-y-auto rounded-t-3xl bg-white p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-200" />
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">All farmer tools</h2>
                  <p className="text-xs text-slate-500">Open any section of your farm workspace</p>
                </div>
                <button type="button" onClick={() => setMoreOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Close</button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {navItems.map(({ href, label, icon: Icon }) => (
                  <Link key={href} to={href} onClick={() => setMoreOpen(false)} className={href === activeHref ? "flex min-h-14 items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800" : "flex min-h-14 items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm font-semibold text-slate-700"}>
                    <Icon size={18} className="shrink-0" />
                    <span className="min-w-0">{label}</span>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </ToastProvider>
  )
}
