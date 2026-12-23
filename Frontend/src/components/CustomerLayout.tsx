import React, { useState } from "react"
import { Outlet, useLocation, useNavigate, Link } from "react-router-dom"
import { ShoppingBag, MessageSquare, Search, LogOut, Bell, User, ChevronDown } from "lucide-react"
import { NotificationBell } from "./NotificationBell"
import { PushNotificationControl, removePushSubscriptionOnLogout } from "./PushNotificationControl"
import { API_BASE_URL } from "../lib/apiBase"
import { ToastProvider } from "../lib/announce"

function CustomerLayoutContent() {
  const [navSearch, setNavSearch] = useState("")
  const [signingOut, setSigningOut] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  const signOut = async () => {
    if (signingOut) return
    setSigningOut(true)
    const token = localStorage.getItem("ahub_token")
    try {
      await removePushSubscriptionOnLogout()
      if (token) await fetch(API_BASE_URL + "/api/auth/logout", { method: "POST", headers: { Authorization: "Bearer " + token } })
    } catch { /* Always complete local sign-out. */ }
    localStorage.removeItem("ahub_token")
    localStorage.removeItem("ahub_user")
    navigate("/sign-in", { replace: true })
  }

  const navItems = [
    { label: "Browse", path: "/customer/browse", icon: Search },
    { label: "Orders", path: "/customer/orders", icon: ShoppingBag },
    { label: "Messages", path: "/customer/messages", icon: MessageSquare },
  ]
  const visibleNavItems = navItems.filter((item) => item.label.toLowerCase().includes(navSearch.toLowerCase()))

  return (
    <div className="portal-shell min-h-screen px-3 sm:px-6 py-3 sm:py-8 pb-24 sm:pb-8 text-slate-800">
      <div className="mx-auto max-w-7xl">
        <header className="portal-hero relative mb-5 rounded-2xl sm:rounded-[2rem] p-4 sm:p-8 text-white shadow-xl">
          <div className="flex flex-col gap-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-11 sm:size-14 shrink-0 place-items-center rounded-xl sm:rounded-2xl border border-[#C6F52D]/40 bg-[#C6F52D]/20 text-[#C6F52D]">
                <ShoppingBag size={24} />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.16em] text-[#C6F52D]">AGRICULTURE HUB / MARKETPLACE</p>
                <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold leading-tight text-white">Customer Portal</h1>
                <p className="mt-1 hidden sm:block text-sm text-slate-200">Shop directly from farmers, manage orders and chat with sellers.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2 border-t border-white/15 pt-4">
              <div className="col-span-2 flex min-w-0 items-center justify-between gap-2 sm:col-span-1 sm:justify-start">
                <div className="flex min-w-0 items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2">
                  <Bell size={17} className="shrink-0 text-[#C6F52D]" />
                  <span className="text-xs font-semibold">Notifications</span>
                  <NotificationBell />
                </div>
                <div className="min-w-0"><PushNotificationControl /></div>
              </div>
              <button type="button" onClick={() => navigate("/get-started")} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20">
                <User size={16} /> Switch role
              </button>
              <button type="button" onClick={signOut} disabled={signingOut} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-extrabold text-rose-700 shadow-sm hover:bg-rose-50 disabled:opacity-60">
                <LogOut size={16} /> {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </div>
        </header>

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

        <nav aria-label="Customer Navigation" className="hidden sm:flex sticky top-2 z-30 mb-5 gap-2 overflow-x-auto rounded-xl border border-slate-200/80 bg-white/95 p-2 shadow-md backdrop-blur-md">
          {visibleNavItems.map(({ label, path, icon: Icon }) => {
            const active = location.pathname === path
            return <Link key={path} to={path} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition min-h-11 ${active ? "bg-[#C6F52D] text-[#07170F]" : "text-slate-600 hover:bg-[#C6F52D]/15"}`}><Icon size={16} />{label}</Link>
          })}
        </nav>
        {visibleNavItems.length === 0 && navSearch && <p className="mb-4 rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center text-xs text-slate-500">No customer pages match “{navSearch}”.</p>}
        <main className="customer-portal-content w-full min-w-0"><Outlet /></main>
      </div>

      <nav aria-label="Customer mobile navigation" className="sm:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-3 border-t border-slate-200 bg-white/95 px-2 py-2 shadow-lg backdrop-blur-md">
        {navItems.map(({ label, path, icon: Icon }) => {
          const active = location.pathname === path
          return <Link key={path} to={path} aria-current={active ? "page" : undefined} className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold ${active ? "text-emerald-700" : "text-slate-500"}`}><Icon size={20} /><span>{label}</span></Link>
        })}
      </nav>
    </div>
  )
}

export function CustomerLayout() {
  return <ToastProvider><CustomerLayoutContent /></ToastProvider>
}
