import React, { ReactNode } from "react"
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
        <main className="max-w-7xl mx-auto px-2 sm:px-6 py-4 sm:py-6">
          {children}
        </main>

        {/* Mobile Bottom Quick Bar */}
        <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 border-t border-slate-200 px-2 py-1 flex justify-around items-center backdrop-blur-md shadow-lg">
          {navItems.slice(0, 5).map(({ href, label, icon: Icon }) => {
            const active = href === activeHref
            return (
              <Link
                key={href}
                to={href}
                className={`flex flex-col items-center justify-center px-2 py-1 rounded-xl transition text-[10px] font-bold min-h-[44px] min-w-[48px] ${
                  active
                    ? "text-emerald-700 font-extrabold"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <Icon
                  size={18}
                  className={active ? "text-emerald-700" : "text-slate-500"}
                />
                <span className="truncate max-w-[56px]">{label}</span>
              </Link>
            )
          })}
        </div>
      </div>
    </ToastProvider>
  )
}
