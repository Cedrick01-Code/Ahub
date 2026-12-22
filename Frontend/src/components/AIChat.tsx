import React, { useState, useRef, useEffect, useCallback } from "react"
import { API_BASE_URL } from "../lib/apiBase"
import {
  Plus,
  Search,
  MoreHorizontal,
  Send,
  Brain,
  Globe,
  Loader2,
  Menu,
  X,
  Trash2,
  Edit2,
  Check,
  Copy,
  RotateCcw,
  ThumbsUp,
  ThumbsDown,
  Volume2,
  Gift,
  PanelLeft,
  Image as ImageIcon,
  Compass,
  Mic,
  Sparkles,
  ChevronRight,
  Sprout,
} from "lucide-react"

export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  createdAt: string
  rating?: "like" | "dislike" | null
  sources?: { title: string; uri: string }[]
  searchWidgetHtml?: string | null
}

export interface ChatSession {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: string
  updatedAt: string
}

const STORAGE_KEY = "ahub_chat_sessions_v2"
const LAST_ACTIVITY_KEY = "ahub_chat_last_opened"

const SUGGESTION_PROMPTS = [
  {
    icon: Gift,
    title: "Agricultural Loans",
    prompt: "How can I apply for crop insurance and farming loans in Rwanda?",
  },
  {
    icon: Sprout,
    title: "Crop Disease Advice",
    prompt: "What are common signs and treatments for maize fall armyworm?",
  },
  {
    icon: Globe,
    title: "Market Prices",
    prompt:
      "What are the latest potato and cassava prices in local Rwandan markets?",
  },
  {
    icon: Compass,
    title: "Planting Season",
    prompt:
      "Which crops are recommended for Season A planting in Eastern Province?",
  },
]

export function AIChat() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [showDeepThink, setShowDeepThink] = useState(false)
  const [isVoiceActive, setIsVoiceActive] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [showSearchInput, setShowSearchInput] = useState(false)

  // 24-hour inactivity check state
  const [is24hInactivityWindow] = useState<boolean>(() => {
    try {
      const lastOpenedStr = localStorage.getItem(LAST_ACTIVITY_KEY)
      if (!lastOpenedStr) return true
      const lastOpened = parseInt(lastOpenedStr, 10)
      const now = Date.now()
      const hoursDiff = (now - lastOpened) / (1000 * 60 * 60)
      return hoursDiff >= 24
    } catch {
      return true
    }
  })
  const [isNewChatClicked, setIsNewChatClicked] = useState<boolean>(false)

  // Update activity timestamp when AI Chat is opened
  useEffect(() => {
    try {
      localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString())
    } catch {
      // ignore
    }
  }, [])

  // Editing session title state
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null)
  const [editingTitleText, setEditingTitleText] = useState("")

  // Editing message state
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null)
  const [editingMessageText, setEditingMessageText] = useState("")

  // Feedback states
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null)
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(
    null,
  )
  const [showAuthPrompt, setShowAuthPrompt] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const sidebarRef = useRef<HTMLAsideElement>(null)
  const renameInputRef = useRef<HTMLInputElement>(null)

  const getToken = useCallback(() => localStorage.getItem("ahub_token"), [])

  // Fetch logged in user info
  const getUserName = useCallback(() => {
    try {
      const userStr = localStorage.getItem("ahub_user")
      if (userStr) {
        const user = JSON.parse(userStr)
        return user.fullName || user.name || user.username || "Farmer"
      }
    } catch {
      // ignore
    }
    return "Guest"
  }, [])

  const userName = getUserName()

  const getUserInitials = (name: string) => {
    if (!name || name === "Guest") return "AH"
    const parts = name.trim().split(/\s+/)
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }

  const userInitials = getUserInitials(userName)

  // Load sessions from localStorage & sync backend
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed: ChatSession[] = JSON.parse(saved)
        setSessions(parsed)
        if (parsed.length > 0 && !activeSessionId) {
          setActiveSessionId(parsed[0].id)
        }
      }
    } catch (e) {
      console.error("Failed to load local chat sessions:", e)
    }
  }, [])

  // Save sessions to localStorage
  const saveSessions = useCallback((updatedSessions: ChatSession[]) => {
    setSessions(updatedSessions)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedSessions))
    } catch (e) {
      console.error("Failed to save chat sessions:", e)
    }
  }, [])

  // Auto scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [sessions, activeSessionId, isLoading])

  // Focus rename input
  useEffect(() => {
    if (editingSessionId && renameInputRef.current) {
      renameInputRef.current.focus()
      renameInputRef.current.select()
    }
  }, [editingSessionId])

  // Close mobile sidebar on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        mobileSidebarOpen &&
        sidebarRef.current &&
        !sidebarRef.current.contains(e.target as Node)
      ) {
        setMobileSidebarOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [mobileSidebarOpen])

  // Get active session
  const activeSession = sessions.find((s) => s.id === activeSessionId) || null
  const currentMessages = activeSession ? activeSession.messages : []

  // Create New Chat
  const handleNewChat = () => {
    const newSessionId = `chat_${Date.now()}`
    const newSession: ChatSession = {
      id: newSessionId,
      title: "New Chat",
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    saveSessions([newSession, ...sessions])
    setActiveSessionId(newSessionId)
    setInputValue("")
    setIsNewChatClicked(true)
    setMobileSidebarOpen(false)
    if (textareaRef.current) textareaRef.current.style.height = "auto"
  }

  // Delete a Chat Session
  const handleDeleteSession = (sessionId: string, e?: React.MouseEvent) => {
    e?.stopPropagation()
    const updated = sessions.filter((s) => s.id !== sessionId)
    saveSessions(updated)
    if (activeSessionId === sessionId) {
      setActiveSessionId(updated.length > 0 ? updated[0].id : null)
    }
  }

  // Start Renaming Chat Session
  const handleStartRename = (session: ChatSession, e?: React.MouseEvent) => {
    e?.stopPropagation()
    setEditingSessionId(session.id)
    setEditingTitleText(session.title)
  }

  // Save Renamed Chat Title
  const handleSaveRename = (sessionId: string) => {
    const trimmed = editingTitleText.trim()
    if (trimmed) {
      const updated = sessions.map((s) =>
        s.id === sessionId
          ? { ...s, title: trimmed, updatedAt: new Date().toISOString() }
          : s,
      )
      saveSessions(updated)
    }
    setEditingSessionId(null)
  }

  // Send Message logic
  const sendPromptToBackend = async (
    promptText: string,
    targetSessionId: string,
  ) => {
    const token = getToken()
    if (!token) {
      setShowAuthPrompt(true)
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/api/operations/assistant`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: promptText, conversationId: targetSessionId }),
      })

      const data = await response.json().catch(() => ({}))
      const answerContent = response.ok
        ? data.message || data.reply || data.data?.answer || "AHub AI returned an empty response. Please try again."
        : data.message || "AHub AI is temporarily unavailable. Please try again."

      const assistantMsg: ChatMessage = {
        id: `msg_asst_${Date.now()}`,
        role: "assistant",
        content: answerContent,
        createdAt: new Date().toISOString(),
        sources: Array.isArray(data.data?.sources) ? data.data.sources : [],
        searchWidgetHtml: data.data?.searchWidgetHtml || null,
      }

      setSessions((prevSessions) => {
        const next = prevSessions.map((s) => {
          if (s.id === targetSessionId) {
            return {
              ...s,
              messages: [...s.messages, assistantMsg],
              updatedAt: new Date().toISOString(),
            }
          }
          return s
        })
        saveSessions(next)
        return next
      })
    } catch {
      const errorMsg: ChatMessage = {
        id: `msg_err_${Date.now()}`,
        role: "assistant",
        content: "AHub could not reach the AI service. Please check your connection and try again.",
        createdAt: new Date().toISOString(),
      }
      setSessions((prevSessions) => {
        const next = prevSessions.map((s) => {
          if (s.id === targetSessionId) {
            return {
              ...s,
              messages: [...s.messages, errorMsg],
              updatedAt: new Date().toISOString(),
            }
          }
          return s
        })
        saveSessions(next)
        return next
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Unified Submit Prompt Handler
  const submitPrompt = async (promptText: string) => {
    const text = promptText.trim()
    if (!text || isLoading) return

    try {
      localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString())
    } catch {
      // ignore
    }

    let targetId = activeSessionId
    let currentSession = sessions.find((s) => s.id === targetId)

    if (!targetId || !currentSession) {
      targetId = `chat_${Date.now()}`
      const titleSnippet =
        text.length > 32 ? text.substring(0, 32) + "..." : text
      currentSession = {
        id: targetId,
        title: titleSnippet,
        messages: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      saveSessions([currentSession, ...sessions])
      setActiveSessionId(targetId)
    } else if (
      currentSession.messages.length === 0 &&
      currentSession.title === "New Chat"
    ) {
      const titleSnippet =
        text.length > 32 ? text.substring(0, 32) + "..." : text
      currentSession.title = titleSnippet
    }

    const userMsg: ChatMessage = {
      id: `msg_user_${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    }

    setSessions((prevSessions) => {
      const next = prevSessions.map((s) => {
        if (s.id === targetId) {
          return {
            ...s,
            title:
              s.messages.length === 0
                ? text.length > 32
                  ? text.substring(0, 32) + "..."
                  : text
                : s.title,
            messages: [...s.messages, userMsg],
            updatedAt: new Date().toISOString(),
          }
        }
        return s
      })
      saveSessions(next)
      return next
    })

    setInputValue("")
    if (textareaRef.current) textareaRef.current.style.height = "auto"

    await sendPromptToBackend(text, targetId)
  }

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (inputValue.trim()) {
      await submitPrompt(inputValue)
    }
  }

  // Edit User Question
  const handleSaveEditQuestion = async (msgId: string) => {
    const newText = editingMessageText.trim()
    if (!newText || !activeSessionId || isLoading) return

    const currentSess = sessions.find((s) => s.id === activeSessionId)
    if (!currentSess) return

    const msgIndex = currentSess.messages.findIndex((m) => m.id === msgId)
    if (msgIndex === -1) return

    const updatedMessages = currentSess.messages.slice(0, msgIndex)

    const editedUserMsg: ChatMessage = {
      id: `msg_user_${Date.now()}`,
      role: "user",
      content: newText,
      createdAt: new Date().toISOString(),
    }

    const newMessages = [...updatedMessages, editedUserMsg]

    const nextSessions = sessions.map((s) =>
      s.id === activeSessionId
        ? { ...s, messages: newMessages, updatedAt: new Date().toISOString() }
        : s,
    )

    saveSessions(nextSessions)
    setEditingMessageId(null)
    setEditingMessageText("")

    await sendPromptToBackend(newText, activeSessionId)
  }

  // Copy message text
  const handleCopy = (content: string, msgId: string) => {
    navigator.clipboard.writeText(content)
    setCopiedMessageId(msgId)
    setTimeout(() => setCopiedMessageId(null), 2000)
  }

  // Regenerate Response
  const handleRegenerate = async (asstMsgIndex: number) => {
    if (!activeSessionId || isLoading) return
    const currentSess = sessions.find((s) => s.id === activeSessionId)
    if (!currentSess) return

    let prevUserMsgText = ""
    for (let i = asstMsgIndex - 1; i >= 0; i--) {
      if (currentSess.messages[i].role === "user") {
        prevUserMsgText = currentSess.messages[i].content
        break
      }
    }

    if (!prevUserMsgText) return

    const newMessages = currentSess.messages.filter(
      (_, idx) => idx !== asstMsgIndex,
    )
    const updatedSessions = sessions.map((s) =>
      s.id === activeSessionId ? { ...s, messages: newMessages } : s,
    )
    saveSessions(updatedSessions)

    await sendPromptToBackend(prevUserMsgText, activeSessionId)
  }

  // Toggle rating
  const handleToggleRating = (
    msgId: string,
    ratingType: "like" | "dislike",
  ) => {
    if (!activeSessionId) return
    const updated = sessions.map((s) => {
      if (s.id === activeSessionId) {
        return {
          ...s,
          messages: s.messages.map((m) => {
            if (m.id === msgId) {
              const newRating = m.rating === ratingType ? null : ratingType
              return { ...m, rating: newRating }
            }
            return m
          }),
        }
      }
      return s
    })
    saveSessions(updated)
  }

  // Speech synthesis toggle
  const handleSpeak = (content: string, msgId: string) => {
    if ("speechSynthesis" in window) {
      if (speakingMessageId === msgId) {
        window.speechSynthesis.cancel()
        setSpeakingMessageId(null)
      } else {
        window.speechSynthesis.cancel()
        const utterance = new SpeechSynthesisUtterance(content)
        utterance.onend = () => setSpeakingMessageId(null)
        window.speechSynthesis.speak(utterance)
        setSpeakingMessageId(msgId)
      }
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const adjustHeight = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    e.target.style.height = "auto"
    e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`
  }

  const filteredSessions = sessions.filter(
    (s) =>
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.messages.some((m) =>
        m.content.toLowerCase().includes(searchQuery.toLowerCase()),
      ),
  )

  return (
    <div className="flex h-full w-full min-h-[500px] bg-[#F8FAF8] text-slate-900 font-sans overflow-hidden relative rounded-2xl border border-slate-200 shadow-sm">
      {/* Mobile sidebar toggle button */}
      <button
        className="absolute top-3 left-3 z-30 lg:hidden p-2 rounded-xl bg-white text-slate-800 border border-slate-200 shadow-xs"
        onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
        aria-label="Toggle sidebar"
      >
        <Menu className="w-5 h-5 text-slate-700" />
      </button>

      {/* Sidebar - Clean Light Theme */}
      <aside
        ref={sidebarRef}
        className={`h-full z-30 flex flex-col transition-all duration-300 ease-in-out shrink-0 bg-white border-r border-slate-200 ${
          sidebarOpen ? "w-[260px]" : "w-[56px]"
        } ${
          mobileSidebarOpen
            ? "absolute inset-y-0 left-0 z-40 w-[260px] shadow-2xl"
            : "hidden lg:flex"
        }`}
      >
        {/* Mobile close button */}
        <button
          className="lg:hidden absolute top-3 right-3 z-50 p-1.5 rounded-lg text-slate-500 hover:text-slate-900"
          onClick={() => setMobileSidebarOpen(false)}
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Sidebar Header */}
        <div className="flex items-center justify-between h-[56px] px-3.5 border-b border-slate-200">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-[#C6F52D] text-[#07170F] font-bold">
              <Sparkles className="w-4 h-4 text-[#07170F]" />
            </div>
            {sidebarOpen && (
              <span className="font-extrabold text-base text-slate-900 tracking-wide">
                AHub AI
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowSearchInput(!showSearchInput)}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors"
              title="Search chats"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors hidden lg:block"
              title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search bar */}
        {sidebarOpen && showSearchInput && (
          <div className="px-3 pt-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search history..."
              className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-1.5 rounded-lg outline-none border border-slate-200 placeholder-slate-400"
            />
          </div>
        )}

        {/* New Chat Button */}
        <div className="p-3">
          <button
            onClick={handleNewChat}
            className="w-full flex items-center justify-center sm:justify-start gap-2.5 px-3.5 py-2.5 rounded-xl transition-all text-left bg-[#C6F52D] hover:bg-[#b8e624] text-[#07170F] font-extrabold text-xs sm:text-sm shadow-xs"
          >
            <Plus className="w-4 h-4 text-[#07170F]" />
            {sidebarOpen && <span>New chat</span>}
          </button>
        </div>

        {/* Navigation items */}
        {sidebarOpen && (
          <div className="px-3 py-1 space-y-0.5 text-xs text-slate-600 border-b border-slate-100 pb-2">
            <button className="w-full flex items-center gap-3 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors text-left font-medium">
              <ImageIcon className="w-4 h-4 text-slate-400" />
              <span>Images</span>
            </button>
            <button className="w-full flex items-center gap-3 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors text-left font-medium">
              <Compass className="w-4 h-4 text-slate-400" />
              <span>Explore</span>
            </button>
          </div>
        )}

        {/* Recents list */}
        <div className="flex-1 overflow-y-auto px-2 py-2">
          {sidebarOpen && (
            <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Recents
            </p>
          )}
          <ul className="space-y-1">
            {filteredSessions.map((session) => {
              const isActive = session.id === activeSessionId
              const isEditing = editingSessionId === session.id

              return (
                <li key={session.id} className="relative group">
                  {isEditing ? (
                    <div className="flex items-center gap-1 px-2 py-1 bg-slate-100 rounded-lg border border-slate-300">
                      <input
                        ref={renameInputRef}
                        type="text"
                        value={editingTitleText}
                        onChange={(e) => setEditingTitleText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSaveRename(session.id)
                          if (e.key === "Escape") setEditingSessionId(null)
                        }}
                        className="w-full bg-transparent text-xs text-slate-900 outline-none"
                      />
                      <button
                        onClick={() => handleSaveRename(session.id)}
                        className="p-1 hover:text-emerald-700 text-slate-700"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => {
                        setActiveSessionId(session.id)
                        setMobileSidebarOpen(false)
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs cursor-pointer transition-colors ${
                        isActive
                          ? "bg-[#07170F] text-white font-bold"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span className="truncate pr-2">{session.title}</span>
                      {sidebarOpen && (
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => handleStartRename(session, e)}
                            className="p-1 text-slate-400 hover:text-slate-900 rounded"
                            title="Rename"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={(e) => handleDeleteSession(session.id, e)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                            title="Delete"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              )
            })}

            {filteredSessions.length === 0 && sidebarOpen && (
              <div className="px-3 py-4 text-center text-xs text-slate-400">
                No recents found
              </div>
            )}
          </ul>
        </div>

        {/* User profile footer */}
        <div className="p-3 border-t border-slate-200 bg-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-full bg-[#07170F] text-[#C6F52D] flex items-center justify-center font-bold text-xs shrink-0">
                {userInitials}
              </div>
              {sidebarOpen && (
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {userName}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-30 lg:hidden bg-black/50 backdrop-blur-xs"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Main Chat Workspace */}
      <main className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative">
        {/* Top Header Bar */}
        <header className="h-[56px] flex items-center justify-between px-4 sm:px-6 border-b border-slate-200 bg-white z-10 shrink-0">
          <div className="flex items-center gap-3">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="hidden lg:block p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors"
                title="Expand sidebar"
              >
                <PanelLeft className="w-5 h-5" />
              </button>
            )}
            <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate pl-8 lg:pl-0">
              {activeSession ? activeSession.title : "AHub Assistant"}
            </h2>
          </div>
        </header>

        {/* Scrollable Chat Viewport */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 flex flex-col items-center">
          <div className="w-full max-w-3xl flex flex-col items-center flex-1">
            {/* Empty State / Welcome Screen */}
            {(!currentMessages || currentMessages.length === 0) &&
              !isLoading && (
                <div className="flex-1 flex flex-col items-center justify-center text-center my-auto py-6 px-3 w-full">
                  <div className="w-12 h-12 rounded-2xl bg-[#07170F] text-[#C6F52D] flex items-center justify-center mb-3 shadow-md shrink-0">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 mb-1">
                    What can I help you with today?
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-md mb-6">
                    Ask about Rwandan agriculture, crop disease, livestock care,
                    market prices, or farming loans.
                  </p>

                  {/* Suggestion prompt cards */}
                  {is24hInactivityWindow && !isNewChatClicked && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 w-full max-w-2xl text-left">
                      {SUGGESTION_PROMPTS.map((item, index) => {
                        const IconComp = item.icon
                        return (
                          <button
                            key={index}
                            onClick={() => submitPrompt(item.prompt)}
                            className="p-3 sm:p-3.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-[#C6F52D] transition-all flex flex-col gap-1.5 group text-left shadow-xs cursor-pointer"
                          >
                            <div className="flex items-center gap-2">
                              <IconComp className="w-4 h-4 text-emerald-700 group-hover:scale-105 transition-transform" />
                              <span className="text-xs font-bold text-slate-900">
                                {item.title}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 leading-snug line-clamp-2">
                              "{item.prompt}"
                            </p>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

            {/* Conversation Messages */}
            <div className="w-full flex flex-col gap-4 sm:gap-5 my-3">
              {currentMessages.map((msg, idx) => {
                const isUser = msg.role === "user"
                const isEditingThis = editingMessageId === msg.id

                return (
                  <div
                    key={msg.id || idx}
                    className={`flex gap-2.5 sm:gap-3.5 w-full group ${
                      isUser ? "justify-end" : "justify-start"
                    }`}
                  >
                    {!isUser && (
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#07170F] text-[#C6F52D] flex items-center justify-center font-bold text-xs shadow-xs">
                        <Sparkles className="w-4 h-4" />
                      </div>
                    )}

                    <div
                      className={`max-w-[88%] sm:max-w-[82%] flex flex-col gap-1.5 ${
                        isUser ? "items-end" : "items-start"
                      }`}
                    >
                      {isEditingThis ? (
                        <div className="w-full bg-white p-3 rounded-2xl border border-slate-300 flex flex-col gap-2 shadow-xs">
                          <textarea
                            value={editingMessageText}
                            onChange={(e) =>
                              setEditingMessageText(e.target.value)
                            }
                            className="w-full bg-transparent text-slate-900 text-xs sm:text-sm outline-none resize-none min-h-[70px]"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => setEditingMessageId(null)}
                              className="px-3 py-1 text-xs rounded-lg bg-slate-100 text-slate-600 hover:text-slate-900"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => handleSaveEditQuestion(msg.id)}
                              className="px-3 py-1 text-xs rounded-lg font-bold text-[#07170F] bg-[#C6F52D] hover:bg-[#b8e624]"
                            >
                              Save & Submit
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          className={`px-4 py-3 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                            isUser
                              ? "bg-[#07170F] text-white rounded-tr-none shadow-xs font-medium"
                              : "bg-white text-slate-800 border border-slate-200 rounded-tl-none shadow-xs"
                          }`}
                        >
                          {msg.content}
                          {!isUser && msg.sources && msg.sources.length > 0 && (
                            <div className="mt-3 pt-2 border-t border-slate-200 space-y-1.5">
                              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Web sources</p>
                              {msg.sources.map((source, sourceIndex) => (
                                <a
                                  key={source.uri || sourceIndex}
                                  href={source.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="block text-xs text-emerald-700 underline break-all"
                                >
                                  {source.title}
                                </a>
                              ))}
                            </div>
                          )}
                          {!isUser && msg.searchWidgetHtml && (
                            <iframe
                              title="Google Search suggestions"
                              srcDoc={msg.searchWidgetHtml}
                              sandbox="allow-scripts allow-popups"
                              referrerPolicy="no-referrer"
                              className="mt-2 w-full rounded-lg border border-slate-200 bg-white"
                              style={{ height: 112 }}
                            />
                          )}
                        </div>
                      )}

                      {!isEditingThis && (
                        <div className="flex items-center gap-1.5 text-slate-400 px-1 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          {isUser ? (
                            <button
                              onClick={() => {
                                setEditingMessageId(msg.id)
                                setEditingMessageText(msg.content)
                              }}
                              className="p-1 hover:text-slate-900 hover:bg-slate-200/60 rounded"
                              title="Edit question"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <>
                              <button
                                onClick={() => handleCopy(msg.content, msg.id)}
                                className="p-1 hover:text-slate-900 hover:bg-slate-200/60 rounded transition-colors"
                                title="Copy response"
                              >
                                {copiedMessageId === msg.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>

                              <button
                                onClick={() => handleRegenerate(idx)}
                                className="p-1 hover:text-slate-900 hover:bg-slate-200/60 rounded transition-colors"
                                title="Regenerate answer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() =>
                                  handleToggleRating(msg.id, "like")
                                }
                                className={`p-1 hover:text-slate-900 hover:bg-slate-200/60 rounded transition-colors ${
                                  msg.rating === "like"
                                    ? "text-emerald-600 font-bold"
                                    : ""
                                }`}
                              >
                                <ThumbsUp className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() =>
                                  handleToggleRating(msg.id, "dislike")
                                }
                                className={`p-1 hover:text-slate-900 hover:bg-slate-200/60 rounded transition-colors ${
                                  msg.rating === "dislike"
                                    ? "text-rose-600 font-bold"
                                    : ""
                                }`}
                              >
                                <ThumbsDown className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => handleSpeak(msg.content, msg.id)}
                                className={`p-1 hover:text-slate-900 hover:bg-slate-200/60 rounded transition-colors ${
                                  speakingMessageId === msg.id
                                    ? "text-emerald-600"
                                    : ""
                                }`}
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    {isUser && (
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#C6F52D] text-[#07170F] flex items-center justify-center font-extrabold text-xs shadow-xs">
                        {userInitials}
                      </div>
                    )}
                  </div>
                )
              })}

              {isLoading && (
                <div className="flex gap-3 w-full">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#07170F] text-[#C6F52D] flex items-center justify-center">
                    <Sparkles className="w-4 h-4 animate-pulse" />
                  </div>
                  <div className="bg-white px-4 py-3 rounded-2xl border border-slate-200 flex items-center gap-2.5 text-xs text-slate-600 shadow-xs font-medium">
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
                    <span>AHub Assistant is thinking...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>
        </div>

        {/* Mobile-Friendly Floating Input Box */}
        <div className="w-full pb-4 sm:pb-5 px-3 sm:px-4 flex justify-center bg-[#F8FAF8]">
          <div className="w-full max-w-3xl flex flex-col gap-2">
            <form onSubmit={handleSend} className="relative w-full">
              <div className="relative rounded-2xl border bg-white border-slate-300 transition-all flex items-center px-3.5 py-2 shadow-md focus-within:border-[#07170F] focus-within:ring-2 focus-within:ring-emerald-100">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value)
                    adjustHeight(e)
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask AHub Assistant..."
                  className="w-full bg-transparent border-none outline-none text-slate-900 placeholder-slate-400 text-xs sm:text-sm py-1 resize-none max-h-[120px] overflow-y-auto leading-relaxed"
                  disabled={isLoading}
                />

                <div className="flex items-center gap-1.5 ml-2 shrink-0 self-center">
                  <button
                    type="button"
                    onClick={() => setShowDeepThink(!showDeepThink)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold transition-all ${
                      showDeepThink
                        ? "bg-[#07170F] text-[#C6F52D]"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <Brain className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Think</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsVoiceActive(!isVoiceActive)}
                    className={`p-1.5 rounded-full transition-colors ${
                      isVoiceActive
                        ? "text-emerald-700 bg-slate-100"
                        : "text-slate-400 hover:text-slate-700"
                    }`}
                    title="Voice input"
                  >
                    <Mic className="w-4 h-4" />
                  </button>

                  <button
                    type="submit"
                    disabled={!inputValue.trim() && !isLoading}
                    className="w-8 h-8 rounded-xl bg-[#C6F52D] text-[#07170F] hover:bg-[#b8e624] flex items-center justify-center font-extrabold transition-all disabled:opacity-40 shadow-xs"
                    title="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </main>

      {/* Auth Prompt Modal */}
      {showAuthPrompt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setShowAuthPrompt(false)}
        >
          <div
            className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 border border-slate-200 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-[#07170F] text-[#C6F52D] mb-4 mx-auto">
              <Sparkles className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 text-center mb-1">
              Sign in required
            </h2>
            <p className="text-center text-xs sm:text-sm text-slate-600 mb-5">
              Please sign in to chat with AHub Assistant. Your conversations
              will be saved to your account.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowAuthPrompt(false)
                  window.location.href = "/get-started"
                }}
                className="flex-1 py-2.5 px-4 rounded-xl font-extrabold text-xs text-[#07170F] bg-[#C6F52D] hover:bg-[#b8e624]"
              >
                Sign In
              </button>
              <button
                onClick={() => setShowAuthPrompt(false)}
                className="flex-1 py-2.5 px-4 rounded-xl font-bold text-xs text-slate-600 bg-slate-100 hover:bg-slate-200"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
