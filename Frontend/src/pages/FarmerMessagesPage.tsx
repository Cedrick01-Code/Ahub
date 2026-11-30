import React, { useState, useEffect, useMemo } from "react"
import { workflowsApi } from "../lib/workflowsApi"
import { FullPageLayout } from "../components/FullPageLayout"
import {
  Search,
  Plus,
  MessageSquare,
  Send,
  Paperclip,
  Image,
  X,
  ChevronLeft,
  ChevronRight,
  User,
  Truck,
  Package,
  MoreVertical,
  Flag,
  Shield,
  Loader2,
  Clock,
  Check,
  CheckCheck,
  Bell,
  Archive,
  XCircle,
} from "lucide-react"

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-sm transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-100"
const card =
  "portal-panel rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:border-emerald-200 hover:shadow-md sm:p-6"

function formatTime(dateString: string | Date | null | undefined) {
  if (!dateString) return ""
  return new Date(dateString).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  })
}

function formatDate(dateString: string | Date | null | undefined) {
  if (!dateString) return ""
  const date = new Date(dateString)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return "Today"
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday"
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" })
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: "RWF",
    minimumFractionDigits: 0,
  }).format(amount)
}

export function FarmerMessagesPage() {
  const [conversations, setConversations] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedConv, setSelectedConv] = useState<any | null>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [search, setSearch] = useState("")
  const [showNewConv, setShowNewConv] = useState(false)
  const [newConvUser, setNewConvUser] = useState("")
  const [contacts, setContacts] = useState<any[]>([])
  const [sending, setSending] = useState(false)

  const fetchConversations = async () => {
    setLoading(true)
    try {
      const result = await workflowsApi<{ data: any[] }>("/conversations")
      setConversations((result.data || []).map((conv) => ({ ...conv, lastMessage: { text: conv.lastMessagePreview || "", createdAt: conv.lastMessageAt } })))
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchConversations()
    workflowsApi<{ data: any[] }>("/contacts").then((result) => setContacts(result.data || [])).catch((error) => console.error("Failed to load message contacts", error))
  }, [])

  const fetchMessages = async (convId: string) => {
    try {
      const result = await workflowsApi<{ data: any[] }>(`/conversations/${convId}/messages`)
      setMessages((result.data || []).map((message) => ({ ...message, text: message.body || message.text || "" })))
    } catch (e) {
      console.error(e)
    }
  }

  const handleSelectConv = async (conv: any) => {
    setSelectedConv(conv)
    await fetchMessages(conv._id)
  }

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConv || sending) return
    setSending(true)
    try {
      await workflowsApi(`/conversations/${selectedConv._id}/messages`, "POST", { body: newMessage.trim() })
      setNewMessage("")
      await fetchMessages(selectedConv._id)
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to send")
    } finally {
      setSending(false)
    }
  }

  const handleCreateConv = async () => {
    if (!newConvUser) return
    try {
      await workflowsApi("/conversations", "POST", { recipientId: newConvUser, contextType: "general", subject: "AHub conversation" })
      setShowNewConv(false)
      setNewConvUser("")
      await fetchConversations()
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to create conversation")
    }
  }

  const filteredConvs = useMemo(() => {
    if (!search) return conversations
    const q = search.toLowerCase()
    return conversations.filter(
      (c) =>
        c.participants?.some((p: any) =>
          p.fullName?.toLowerCase().includes(q),
        ) ||
        c.subject?.toLowerCase().includes(q) ||
        c.lastMessage?.text?.toLowerCase().includes(q),
    )
  }, [conversations, search])

  return (
    <FullPageLayout
      title="Messages"
      subtitle="Communicate with customers, farmers, and officers"
      activeHref="/farmer/messages"
    >
      <div className="flex h-[calc(100dvh-13rem)] min-h-[460px] gap-4 overflow-hidden">
        {/* Conversations List */}
        <div className={`w-full lg:w-96 min-w-0 flex-col ${selectedConv ? "hidden lg:flex" : "flex"}`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900">Conversations</h3>
            <button
              onClick={() => setShowNewConv(true)}
              className="p-2 rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition"
            >
              <Plus size={18} />
            </button>
          </div>
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="search"
              placeholder="Search conversations..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={input + " pl-10"}
            />
          </div>
          <div className="flex-1 overflow-y-auto space-y-2">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="animate-pulse rounded-xl border border-slate-200 p-4"
                  >
                    <div className="h-5 bg-slate-200 rounded w-3/4 mb-2" />
                    <div className="h-4 bg-slate-200 rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : filteredConvs.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <MessageSquare className="mx-auto h-10 w-10 text-slate-300 mb-2" />
                <p>No conversations yet</p>
                <p className="text-sm">Start a new conversation</p>
              </div>
            ) : (
              filteredConvs.map((conv) => {
                const other = conv.participants?.find(
                  (p: any) => p._id !== conv.participants?.[0]?._id,
                )
                const unread =
                  conv.unreadCount?.get?.(conv.participants?.[0]?._id) || 0
                return (
                  <button
                    key={conv._id}
                    onClick={() => handleSelectConv(conv)}
                    className={`w-full text-left p-3 rounded-xl transition ${
                      selectedConv?._id === conv._id
                        ? "bg-emerald-50 border border-emerald-200"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 text-emerald-700">
                        {other?.fullName?.[0] || "?"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-slate-900 truncate">
                            {other?.fullName || "Unknown"}
                          </p>
                          {unread > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-600 text-white">
                              {unread}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-500 truncate">
                          {conv.lastMessage?.text || "No messages yet"}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          {formatTime(conv.lastMessage?.createdAt)}
                        </p>
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className={`flex-1 min-w-0 flex-col ${selectedConv ? "flex" : "hidden lg:flex"}`}>
          {selectedConv ? (
            <>
              {/* Chat Header */}
              <div className="flex items-center justify-between gap-2 p-3 sm:p-4 border-b border-slate-200 bg-white">
                <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                  <button type="button" onClick={() => setSelectedConv(null)} className="lg:hidden shrink-0 rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label="Back to conversations"><ChevronLeft size={20} /></button>
                  <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
                    {selectedConv.participants?.find(
                      (p: any) => p._id !== selectedConv.participants?.[0]?._id,
                    )?.fullName?.[0] || "?"}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">
                      {selectedConv.participants?.find(
                        (p: any) =>
                          p._id !== selectedConv.participants?.[0]?._id,
                      )?.fullName || "Unknown"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {
                        selectedConv.participants?.find(
                          (p: any) =>
                            p._id !== selectedConv.participants?.[0]?._id,
                        )?.sector
                      }
                      ,{" "}
                      {
                        selectedConv.participants?.find(
                          (p: any) =>
                            p._id !== selectedConv.participants?.[0]?._id,
                        )?.district
                      }
                    </p>
                  </div>
                </div>
                <div className="hidden sm:flex items-center gap-2">
                  {selectedConv.relatedProductId && (
                    <span className="px-2 py-1 text-xs bg-emerald-100 text-emerald-700 rounded-full">
                      Product: {selectedConv.relatedProductId.title}
                    </span>
                  )}
                  {selectedConv.relatedOrderId && (
                    <span className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-full">
                      Order: {selectedConv.relatedOrderId._id?.slice(-8)}
                    </span>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div
                className="flex-1 overflow-y-auto p-4 space-y-4"
                style={{ background: "#f5f5f5" }}
              >
                {messages.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-slate-500">
                    <p>No messages yet. Start the conversation!</p>
                  </div>
                ) : (
                  messages.map((msg, idx) => {
                    const currentUser = JSON.parse(localStorage.getItem("ahub_user") || "{}")
                    const isMine = String(msg.senderId?._id || msg.senderId) === String(currentUser.id || currentUser._id || "")
                    return (
                      <div
                        key={idx}
                        className={`flex ${
                          isMine ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[70%] ${
                            isMine
                              ? "bg-emerald-600 text-white rounded-2xl rounded-tr-md"
                              : "bg-white text-slate-900 rounded-2xl rounded-tl-md shadow-sm"
                          }`}
                        >
                          {msg.image && (
                            <img
                              src={msg.image}
                              alt="Shared"
                              className="w-full h-40 object-cover rounded-t-xl"
                            />
                          )}
                          <div className="p-3">
                            <p className="text-sm">{msg.text}</p>
                            {msg.productShare && (
                              <div className="mt-2 p-2 bg-slate-100 rounded-xl text-xs">
                                <p className="font-semibold">
                                  {msg.productShare.title}
                                </p>
                                <p>
                                  {formatCurrency(msg.productShare.price)} /{" "}
                                  {msg.productShare.image ? "📷" : ""}
                                </p>
                              </div>
                            )}
                            {msg.orderShare && (
                              <div className="mt-2 p-2 bg-blue-50 rounded-xl text-xs border border-blue-100">
                                <p className="font-semibold text-blue-800">
                                  Order #{msg.orderShare.orderId?.slice(-8)}
                                </p>
                                <p className="text-blue-600">
                                  Status: {msg.orderShare.status}
                                </p>
                              </div>
                            )}
                            <p className="text-xs opacity-60 mt-1 text-right">
                              {formatTime(msg.createdAt)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              {/* Message Input */}
              <div className="p-3 sm:p-4 border-t border-slate-200 bg-white">
                <div className="flex items-center gap-2">
                  <button
                    className="p-2 text-slate-400 hover:text-slate-600"
                    title="Attach image"
                  >
                    <Image size={20} />
                  </button>
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className={input + " flex-1"}
                    onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || sending}
                    className="p-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Send size={20} />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-500 bg-white">
              <div className="text-center">
                <MessageSquare className="mx-auto h-16 w-16 text-slate-300 mb-4" />
                <p className="text-lg font-medium">Select a conversation</p>
                <p className="text-sm mt-1">Or start a new one</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* New Conversation Modal */}
      {showNewConv && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowNewConv(false)}
        >
          <div
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white rounded-2xl p-4 sm:p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold mb-4">New Conversation</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Select User
                </label>
                <select value={newConvUser} onChange={(e) => setNewConvUser(e.target.value)} className={input}>
                  <option value="">Choose an active AHub user...</option>
                  {contacts.map((contact) => <option key={contact._id} value={contact._id}>{contact.fullName} · {contact.portal}{contact.sector ? " · " + contact.sector : ""}</option>)}
                </select>
                {contacts.length === 0 && <p className="mt-2 text-xs text-slate-500">No eligible contacts are currently available.</p>}
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  onClick={() => setShowNewConv(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateConv}
                  disabled={!newConvUser}
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  Start
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </FullPageLayout>
  )
}
