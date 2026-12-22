import React, { useState } from "react"
import { Outlet, useLocation, useNavigate, Link } from "react-router-dom"
import {
  ShoppingBag,
  ShoppingCart,
  MessageSquare,
  Search,
  LogOut,
  User,
  Sprout,
  ChevronDown,
} from "lucide-react"
import { NotificationBell } from "./NotificationBell"
import { PushNotificationControl, removePushSubscriptionOnLogout } from "./PushNotificationControl"
import { API_BASE_URL } from "../lib/apiBase"
import { ToastProvider, useAnnounce } from "../lib/announce"

function CustomerLayoutContent() {
  const [profileOpen, setProfileOpen] = useState(false)
  const [navSearch, setNavSearch] = useState("")
  const location = useLocation()
  const navigate = useNavigate()
  const { announce } = useAnnounce()

  const signOut = async () => {
    const token = localStorage.getItem("ahub_token")
    try {
      await removePushSubscriptionOnLogout()
      if (token) await fetch(API_BASE_URL + "/api/auth/logout", { method: "POST", headers: { Authorization: "Bearer " + token } })
    } catch { /* Always complete local sign-out. */ }
    localStorage.removeItem("ahub_token")
    localStorage.removeItem("ahub_user")
    navigate("/sign-in", { replace: true })
  }

  const isCurrent = (path: string) => location.pathname === path
  const navItems = [
    { label: "Browse Products", path: "/customer/browse", icon: Search },
    {
      label: "My Orders & Messages",
      path: "/customer/orders",
      icon: MessageSquare,
    },
  ]

  const visibleNavItems = navItems.filter((item) =>
    item.label.toLowerCase().includes(navSearch.toLowerCase())
  )

  return (
    <div className="portal-shell min-h-screen px-2 sm:px-6 py-3 sm:py-8 text-slate-800 pb-20 sm:pb-8">
      <div className="mx-auto max-w-7xl">
        {/* Header Hero Banner */}
        <header className="portal-hero mb-4 sm:mb-6 overflow-hidden rounded-2xl sm:rounded-[2rem] p-4 sm:p-8 text-white shadow-xl">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-4">
              <span className="grid size-10 sm:size-14 place-items-center rounded-xl sm:rounded-2xl bg-[#C6F52D]/20 border border-[#C6F52D]/40 text-[#C6F52D]">
                <ShoppingBag size={24} />
              </span>
              <div>
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#C6F52D]">
                  AGRICULTURE HUB <span className="mx-1 text-white/40">/</span>{" "}
                  MARKETPLACE
                </p>
                <h1 className="mt-0.5 font-[Manrope] text-lg sm:text-3xl font-extrabold text-white leading-tight">
                  Customer Portal
                </h1>
                <p className="hidden sm:block mt-1 text-xs sm:text-sm text-slate-200">
                  Direct agricultural produce marketplace, orders, and farmer
                  connection.
                </p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2">
              <NotificationBell announce={announce} />
              <PushNotificationControl />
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
        </header>

        {/* Workspace navigation tools */}
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">Your workspace</p>
            <p className="mt-0.5 text-xs text-slate-500">Find products, follow purchases and stay connected with farmers.</p>
          </div>
          <label className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 shadow-sm focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-100 sm:max-w-xs">
            <Search size={16} className="text-slate-400" />
            <input value={navSearch} onChange={(event) => setNavSearch(event.target.value)} aria-label="Search customer navigation" placeholder="Find a workspace page..." className="min-w-0 flex-1 bg-transparent text-xs font-medium outline-none placeholder:text-slate-400" />
            {navSearch && <button type="button" onClick={() => setNavSearch("")} aria-label="Clear search" className="text-slate-400">×</button>}
          </label>
        </div>

        {/* Top Navigation */}
        <nav
          aria-label="Customer Navigation"
          className="portal-nav hidden sm:flex sticky top-2 z-30 mb-5 gap-2 overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 sm:p-2 shadow-md backdrop-blur-md"
        >
          {visibleNavItems.map(({ label, path, icon: Icon }) => {
            const active = isCurrent(path)
            return (
              <Link
                key={path}
                to={path}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg sm:rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition focus:outline-none min-h-[44px] ${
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

        {visibleNavItems.length === 0 && navSearch && <p className="mb-4 rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center text-xs text-slate-500">No customer pages match “{navSearch}”.</p>}

        {/* Outlet for standalone page */}
        <main className="customer-portal-content w-full min-w-0">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Bar */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 border-t border-slate-200 px-4 py-2 flex justify-around items-center backdrop-blur-md shadow-lg">
        {visibleNavItems.map(({ label, path, icon: Icon }) => {
          const active = isCurrent(path)
          const shortLabel = path === "/customer/browse" ? "Browse" : "Orders"
          return (
            <Link
              key={path}
              to={path}
              aria-current={active ? "page" : undefined}
              className={active ? "flex flex-1 flex-col items-center justify-center gap-1 px-2 py-1 rounded-xl text-[10px] font-extrabold min-h-[48px] min-w-0 text-emerald-700" : "flex flex-1 flex-col items-center justify-center gap-1 px-2 py-1 rounded-xl text-[10px] font-bold min-h-[48px] min-w-0 text-slate-500"}
            >
              <Icon size={20} className={active ? "text-emerald-700" : "text-slate-500"} />
              <span>{shortLabel}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function CustomerLayout() {
  return (
    <ToastProvider>
      <CustomerLayoutContent />
    </ToastProvider>
  )
}
