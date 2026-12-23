import React, { useCallback, useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { MessageSquare, Search, Send, Plus, ChevronLeft, Loader2, UserRound } from "lucide-react"
import { workflowsApi } from "../../lib/workflowsApi"

const input = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"

export function CustomerMessagesPage() {
  const [params, setParams] = useSearchParams()
  const [conversations, setConversations] = useState<any[]>([])
  const [contacts, setContacts] = useState<any[]>([])
  const [messages, setMessages] = useState<any[]>([])
  const [selected, setSelected] = useState<any | null>(null)
  const [search, setSearch] = useState("")
  const [draft, setDraft] = useState("")
  const [newContact, setNewContact] = useState("")
  const [farmerDistrict, setFarmerDistrict] = useState("")
  const [farmerSector, setFarmerSector] = useState("")
  const [farmerSearch, setFarmerSearch] = useState("")
  const [showNew, setShowNew] = useState(false)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState("")

  const currentUser = useMemo(() => {
    try { return JSON.parse(localStorage.getItem("ahub_user") || "{}") } catch { return {} }
  }, [])

  const otherParticipant = (conv: any) => (conv.participants || []).find((p: any) => String(p._id || p.id) !== String(currentUser.id || currentUser._id)) || (conv.participants || [])[0]
  const displayName = (conv: any) => otherParticipant(conv)?.preferredName || otherParticipant(conv)?.fullName || otherParticipant(conv)?.name || "Farmer"

  const loadConversations = useCallback(async () => {
    try {
      const result = await workflowsApi<{data:any[]}>("/conversations")
      const rows = result.data || []
      setConversations(rows)
      const wanted = params.get("conversation")
      if (wanted) {
        const found = rows.find((row) => String(row._id) === wanted)
        if (found) setSelected(found)
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load conversations.") }
    finally { setLoading(false) }
  }, [params])

  useEffect(() => {
    void loadConversations()
    workflowsApi<{data:any[]}>("/contacts").then((r) => setContacts(r.data || [])).catch(() => {})
  }, [loadConversations])

  const loadMessages = useCallback(async (id: string) => {
    try {
      const result = await workflowsApi<{data:any[]}>(`/conversations/${id}/messages`)
      setMessages((result.data || []).map((m) => ({...m, text:m.body || m.text || ""})))
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load messages.") }
  }, [])

  useEffect(() => {
    if (!selected?._id) return
    void loadMessages(selected._id)
    const timer = window.setInterval(() => void loadMessages(selected._id), 12000)
    return () => window.clearInterval(timer)
  }, [selected?._id, loadMessages])

  const choose = (conv: any) => {
    setSelected(conv)
    setParams({conversation:String(conv._id)})
    setError("")
  }

  const startConversation = async () => {
    if (!newContact) return
    setError("")
    try {
      const result = await workflowsApi<any>("/conversations", "POST", {recipientId:newContact, contextType:"general", subject:"Customer enquiry"})
      const conv = result.data || result.conversation || result
      setShowNew(false)
      setNewContact("")
      setFarmerDistrict("")
      setFarmerSector("")
      setFarmerSearch("")
      await loadConversations()
      if (conv?._id || conv?.id) choose({...conv, _id:conv._id || conv.id})
      else setError("Conversation created. Refresh the list to open it.")
    } catch (e) { setError(e instanceof Error ? e.message : "Could not start chat with this farmer.") }
  }

  const send = async () => {
    if (!draft.trim() || !selected?._id || sending) return
    setSending(true)
    setError("")
    try {
      await workflowsApi(`/conversations/${selected._id}/messages`, "POST", {body:draft.trim()})
      setDraft("")
      await loadMessages(selected._id)
      await loadConversations()
    } catch (e) { setError(e instanceof Error ? e.message : "Message could not be sent.") }
    finally { setSending(false) }
  }

  const farmerContacts = contacts.filter((contact) => String(contact.portal || '').toLowerCase() === 'farmer').sort((a, b) => String(a.preferredName || a.fullName || a.name || '').localeCompare(String(b.preferredName || b.fullName || b.name || '')))
  const districts = Array.from(new Set(farmerContacts.map((farmer) => String(farmer.district || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b))
  const sectors = Array.from(new Set(farmerContacts.filter((farmer) => !farmerDistrict || String(farmer.district || '') === farmerDistrict).map((farmer) => String(farmer.sector || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b))
  const matchingFarmers = farmerContacts.filter((farmer) => {
    const name = String(farmer.preferredName || farmer.fullName || farmer.name || '')
    const query = farmerSearch.trim().toLocaleLowerCase()
    return (!farmerDistrict || String(farmer.district || '') === farmerDistrict) && (!farmerSector || String(farmer.sector || '') === farmerSector) && (!query || [name, farmer.district, farmer.sector, farmer.province].some((value) => String(value || '').toLocaleLowerCase().includes(query)))
  })

  const filtered = conversations.filter((c) => {
    const q = search.toLowerCase()
    return !q || displayName(c).toLowerCase().includes(q) || String(c.subject || "").toLowerCase().includes(q) || String(c.lastMessagePreview || "").toLowerCase().includes(q)
  })

  return (
    <section className="space-y-4">
      <div>
        <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">Customer workspace</p>
        <h2 className="mt-1 flex items-center gap-2 text-2xl font-extrabold text-slate-900"><MessageSquare className="text-emerald-600"/> Chat with farmers</h2>
        <p className="mt-1 text-sm text-slate-600">Ask about availability, prices, pickup and delivery before or after ordering.</p>
      </div>
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      <div className="flex min-h-[65vh] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <aside className={`w-full shrink-0 flex-col border-r border-slate-200 sm:w-80 ${selected ? "hidden sm:flex" : "flex"}`}>
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 p-3">
            <strong className="text-sm text-slate-900">Conversations</strong>
            <button type="button" onClick={() => setShowNew(true)} className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-emerald-700 px-3 text-xs font-bold text-white"><Plus size={15}/> New chat</button>
          </div>
          <div className="p-3"><label className="relative block"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400"/><input className={input+" pl-9"} value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search chats"/></label></div>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
            {loading ? <div className="p-5 text-center text-sm text-slate-500"><Loader2 className="mx-auto mb-2 animate-spin"/>Loading chats…</div> : filtered.length ? filtered.map((c)=><button key={c._id} type="button" onClick={()=>choose(c)} className={`w-full rounded-xl p-3 text-left hover:bg-emerald-50 ${selected?._id===c._id?"bg-emerald-50 ring-1 ring-emerald-200":""}`}><p className="truncate text-sm font-bold text-slate-900">{displayName(c)}</p><p className="mt-1 truncate text-xs text-slate-500">{c.lastMessagePreview || c.subject || "Start chatting with this farmer"}</p></button>) : <p className="p-5 text-center text-sm text-slate-500">No conversations yet. Start a chat with a farmer.</p>}
          </div>
        </aside>
        <div className={`min-w-0 flex-1 flex-col ${selected ? "flex" : "hidden sm:flex"}`}>
          {selected ? <>
            <div className="flex items-center gap-3 border-b border-slate-100 p-3">
              <button type="button" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 sm:hidden" onClick={()=>setSelected(null)} aria-label="Back to conversations"><ChevronLeft/></button>
              <span className="grid size-10 place-items-center rounded-full bg-emerald-100 text-emerald-700"><UserRound/></span>
              <div className="min-w-0"><p className="truncate text-sm font-bold text-slate-900">{displayName(selected)}</p><p className="text-xs text-slate-500">AHub farmer conversation</p></div>
            </div>
            <div className="min-h-[300px] flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3 sm:p-5">
              {messages.length ? messages.map((m,i)=>{const sender=String(m.senderId?._id || m.senderId || "");const mine=sender===String(currentUser.id || currentUser._id || "");return <div key={m._id || i} className={`flex ${mine?"justify-end":"justify-start"}`}><div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${mine?"bg-emerald-700 text-white":"border border-slate-200 bg-white text-slate-800"}`}><p className="whitespace-pre-wrap break-words">{m.text}</p><p className="mt-1 text-right text-[10px] opacity-60">{m.createdAt ? new Date(m.createdAt).toLocaleString() : ""}</p></div></div>}) : <div className="grid h-full place-items-center text-center text-sm text-slate-500">No messages yet. Send the first message.</div>}
            </div>
            <form onSubmit={(e)=>{e.preventDefault();void send()}} className="flex gap-2 border-t border-slate-100 bg-white p-3"><input className={input+" min-w-0 flex-1"} value={draft} onChange={(e)=>setDraft(e.target.value)} placeholder="Write a message to the farmer…"/><button disabled={!draft.trim()||sending} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-bold text-white disabled:opacity-50"><Send size={17}/><span className="hidden sm:inline">{sending?"Sending":"Send"}</span></button></form>
          </> : <div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-slate-500"><MessageSquare size={48} className="mb-3 text-slate-300"/><p className="font-semibold text-slate-700">Select a conversation</p><p className="mt-1 text-sm">Or start a new chat with a farmer.</p><button type="button" onClick={()=>setShowNew(true)} className="mt-4 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white">Find a farmer</button></div>}
        </div>
      </div>

      {showNew && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3" onClick={()=>setShowNew(false)}>
        <div className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e)=>e.stopPropagation()}>
          <div className="border-b border-slate-100 p-5"><h3 className="text-lg font-extrabold text-slate-900">Find a farmer</h3><p className="mt-1 text-sm text-slate-500">Choose a district and sector, then search farmers by their preferred display name.</p></div>
          <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-4 sm:grid-cols-2">
            <label className="text-xs font-bold text-slate-700">District<select className={input+" mt-1"} value={farmerDistrict} onChange={(e)=>{setFarmerDistrict(e.target.value);setFarmerSector("");setNewContact("")}}><option value="">All districts</option>{districts.map((district)=><option key={district} value={district}>{district}</option>)}</select></label>
            <label className="text-xs font-bold text-slate-700">Sector<select className={input+" mt-1"} value={farmerSector} onChange={(e)=>{setFarmerSector(e.target.value);setNewContact("")}}><option value="">All sectors</option>{sectors.map((sector)=><option key={sector} value={sector}>{sector}</option>)}</select></label>
            <label className="relative sm:col-span-2"><span className="mb-1 block text-xs font-bold text-slate-700">Search farmer</span><Search className="absolute left-3 top-10 h-4 w-4 text-slate-400"/><input className={input+" pl-9"} value={farmerSearch} onChange={(e)=>setFarmerSearch(e.target.value)} placeholder="Type a farmer preferred name…"/></label>
          </div>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3">
            {matchingFarmers.length ? matchingFarmers.map((farmer:any)=>{
              const id=String(farmer._id || farmer.id || "")
              const name=farmer.preferredName || farmer.fullName || farmer.name || "Farmer"
              const place=[farmer.sector,farmer.district].filter(Boolean).join(" · ")
              return <button key={id} type="button" onClick={()=>setNewContact(id)} className={"flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition "+(newContact===id?"border-emerald-500 bg-emerald-50":"border-transparent hover:bg-slate-50")}>
                <span className="min-w-0"><span className="block truncate text-sm font-bold text-slate-900">{name}</span><span className="mt-0.5 block truncate text-xs text-slate-500">{place || farmer.province || "Location not provided"}</span></span>
                <span className={"shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-bold "+(newContact===id?"bg-emerald-700 text-white":"bg-slate-100 text-slate-600")}>{newContact===id?"Selected":"Choose"}</span>
              </button>
            }) : <p className="p-6 text-center text-sm text-slate-500">{farmerContacts.length ? "No farmers match those filters. Try another district, sector or name." : "No active farmer profiles are available yet."}</p>}
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 p-4"><span className="text-xs text-slate-500">{matchingFarmers.length} farmer{matchingFarmers.length===1?"":"s"} found</span><div className="flex gap-2"><button type="button" onClick={()=>setShowNew(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">Cancel</button><button type="button" disabled={!newContact} onClick={()=>void startConversation()} className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">Start chat</button></div></div>
        </div>
      </div>}
    </section>
  )
}
