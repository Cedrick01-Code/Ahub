import React, { useState, useRef, useEffect, useCallback } from "react"
import { API_BASE_URL } from "../lib/apiBase"
import {
  Send,
  X,
  Loader2,
  Sparkles,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Users,
  MapPin,
  Sprout,
  Truck,
  type LucideIcon,
} from "lucide-react"

interface GroundingSource {
  title: string
  uri: string
}

interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  createdAt: string
  sources?: GroundingSource[]
  searchWidgetHtml?: string | null
}

interface QuickAction {
  label: string
  prompt: string
  icon: LucideIcon
}

const COLORS = {
  accent: "#10B981",
  accentHover: "#059669",
  accentGlow: "rgba(16, 185, 129, 0.4)",
  bgMain: "#FFFFFF",
  bgCard: "#F8FAF8",
  bgInput: "#F0FDF4",
  borderSubtle: "#BBF7D0",
  borderMain: "#86EFAC",
  textPrimary: "#14532D",
  textSecondary: "#166534",
  textMuted: "#6B9B7B",
  textPlaceholder: "#86BFA7",
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    label: "How AHub works",
    prompt: "Explain how AHub works and what it does",
    icon: Sparkles,
  },
  {
    label: "For Farmers",
    prompt: "What can farmers do on AHub?",
    icon: Sprout,
  },
  {
    label: "For Buyers",
    prompt: "How can buyers find and purchase products?",
    icon: Truck,
  },
  {
    label: "Registration Help",
    prompt: "How do I register as a farmer?",
    icon: BookOpen,
  },
  {
    label: "Marketplace",
    prompt: "How does the marketplace work?",
    icon: Users,
  },
]

export function ChatbotWidget({
  position = "bottom-right",
  title = "AHub Assistant",
  subtitle = "Ask me anything about AHub",
  initialOpen = false,
}: {
  position?: "bottom-right" | "bottom-left"
  title?: string
  subtitle?: string
  initialOpen?: boolean
} = {}) {
  const [isOpen, setIsOpen] = useState(initialOpen)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [showQuickActions, setShowQuickActions] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const widgetRef = useRef<HTMLDivElement>(null)

  const getToken = useCallback(() => localStorage.getItem("ahub_token"), [])

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  // Auto-focus textarea when widget opens
  useEffect(() => {
    if (isOpen && textareaRef.current) {
      setTimeout(() => textareaRef.current?.focus(), 100)
    }
  }, [isOpen])

  const addMessage = (
    role: "user" | "assistant",
    content: string,
    grounding?: { sources?: GroundingSource[]; searchWidgetHtml?: string | null },
  ) => {
    const newMessage: ChatMessage = {
      id: `${role}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      role,
      content,
      createdAt: new Date().toISOString(),
      sources: grounding?.sources || [],
      searchWidgetHtml: grounding?.searchWidgetHtml || null,
    }
    setMessages((prev) => [...prev, newMessage])
    setShowQuickActions(false)
  }

  const sendMessage = async (text?: string) => {
    const messageText = (text || inputValue).trim()
    if (!messageText || isLoading) return

    addMessage("user", messageText)
    setInputValue("")
    setIsLoading(true)

    try {
      const token = getToken()
      const endpoint = token ? "/api/operations/assistant" : "/api/operations/assistant/public"
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ question: messageText }),
      })

      const data = await response.json().catch(() => ({}))
      const answerContent = response.ok
        ? data.message || data.reply || data.data?.answer || "AHub AI returned an empty response. Please try again."
        : data.message || "AHub AI is temporarily unavailable. Please try again."

      addMessage("assistant", answerContent, {
        sources: Array.isArray(data.data?.sources) ? data.data.sources : [],
        searchWidgetHtml: data.data?.searchWidgetHtml || null,
      })
    } catch {
      addMessage(
        "assistant",
        "I could not reach AHub AI. Please check your connection and try again.",
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleQuickAction = (prompt: string) => {
    sendMessage(prompt)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sendMessage()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }


  // Position styles
  const positionStyles = {
    "bottom-right": { bottom: "24px", right: "24px" },
    "bottom-left": { bottom: "24px", left: "24px" },
  }

  return (
    <>
      {/* Floating Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed z-50 flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-3 text-white font-medium shadow-xl hover:bg-emerald-700 transition-all duration-300 hover:shadow-2xl"
          style={positionStyles[position]}
          aria-label="Open AHub Assistant"
        >
          <Sparkles className="w-5 h-5" />
          <span className="hidden sm:inline">Assistant</span>
        </button>
      )}

      {/* Chat Widget */}
      {isOpen && (
        <div
          ref={widgetRef}
          className="fixed z-50 flex flex-col w-[380px] max-w-[calc(100vw-48px)] rounded-2xl shadow-2xl overflow-hidden"
          style={{
            ...positionStyles[position],
            top: "auto",
            maxHeight: "calc(100vh - 48px)",
            backgroundColor: COLORS.bgMain,
            border: `1px solid ${COLORS.borderSubtle}`,
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between p-4 border-b"
            style={{
              borderColor: COLORS.borderSubtle,
              backgroundColor: COLORS.bgCard,
            }}
          >
            <div className="flex items-center gap-3">
              <div
                className="flex items-center justify-center w-10 h-10 rounded-xl"
                style={{ backgroundColor: `${COLORS.accent}20` }}
              >
                <Sparkles
                  className="w-5 h-5"
                  style={{ color: COLORS.accent }}
                />
              </div>
              <div>
                <h3
                  className="font-semibold text-sm"
                  style={{ color: COLORS.textPrimary }}
                >
                  {title}
                </h3>
                <p className="text-xs" style={{ color: COLORS.textMuted }}>
                  {subtitle}
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-2 rounded-lg hover:bg-emerald-50 transition-colors"
              style={{ color: COLORS.textMuted }}
              aria-label="Close chat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div
            className="flex-1 overflow-y-auto p-4 space-y-4"
            style={{ maxHeight: "400px", backgroundColor: COLORS.bgCard }}
          >
            {messages.length === 0 && showQuickActions && (
              <div className="space-y-3">
                <p
                  className="text-sm font-medium"
                  style={{ color: COLORS.textSecondary }}
                >
                  How can I help you?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {QUICK_ACTIONS.map((action) => (
                    <button
                      key={action.label}
                      onClick={() => handleQuickAction(action.prompt)}
                      className="p-3 rounded-xl text-left text-xs border transition-all hover:shadow-md"
                      style={{
                        borderColor: COLORS.borderSubtle,
                        backgroundColor: COLORS.bgInput,
                        color: COLORS.textPrimary,
                      }}
                    >
                      <action.icon
                        className="w-4 h-4 mb-1"
                        style={{ color: COLORS.accent }}
                      />
                      <span className="font-medium">{action.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {msg.role === "assistant" && (
                  <div
                    className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: `${COLORS.accent}20` }}
                  >
                    <Sparkles
                      className="w-4 h-4"
                      style={{ color: COLORS.accent }}
                    />
                  </div>
                )}
                <div
                  className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${
                    msg.role === "user" ? "rounded-br-md" : "rounded-bl-md"
                  }`}
                  style={{
                    backgroundColor:
                      msg.role === "user" ? COLORS.accent : COLORS.bgInput,
                    color: msg.role === "user" ? "#FFFFFF" : COLORS.textPrimary,
                    border: `1px solid ${
                      msg.role === "user" ? COLORS.accent : COLORS.borderSubtle
                    }`,
                  }}
                >
                  {msg.content}
                  {msg.role === "assistant" && msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-emerald-200 space-y-1.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wide opacity-70">Web sources</p>
                      {msg.sources.map((source, index) => (
                        <a
                          key={source.uri || index}
                          href={source.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block text-xs underline break-all"
                        >
                          {source.title}
                        </a>
                      ))}
                    </div>
                  )}
                  {msg.role === "assistant" && msg.searchWidgetHtml && (
                    <iframe
                      title="Google Search suggestions"
                      srcDoc={msg.searchWidgetHtml}
                      sandbox="allow-scripts allow-popups"
                      referrerPolicy="no-referrer"
                      className="mt-2 w-full rounded-lg border border-emerald-200 bg-white"
                      style={{ height: 112 }}
                    />
                  )}
                </div>
                {msg.role === "user" && (
                  <div
                    className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-white"
                    style={{ backgroundColor: COLORS.accent }}
                  >
                    U
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3 justify-start">
                <div
                  className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center animate-pulse"
                  style={{ backgroundColor: `${COLORS.accent}20` }}
                >
                  <Sparkles
                    className="w-4 h-4"
                    style={{ color: COLORS.accent }}
                  />
                </div>
                <div
                  className="px-4 py-2.5 rounded-2xl rounded-bl-md text-sm"
                  style={{
                    backgroundColor: COLORS.bgInput,
                    color: COLORS.textMuted,
                  }}
                >
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-transparent border-t-emerald-500 rounded-full animate-spin" />
                    Thinking...
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-4 border-t"
            style={{
              borderColor: COLORS.borderSubtle,
              backgroundColor: COLORS.bgCard,
            }}
          >
            <div className="flex items-center gap-2">
              <input
                ref={textareaRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about AHub..."
                className="flex-1 px-4 py-2.5 rounded-full text-sm outline-none transition-colors"
                style={{
                  backgroundColor: COLORS.bgInput,
                  border: `1px solid ${COLORS.borderSubtle}`,
                  color: COLORS.textPrimary,
                }}
                disabled={isLoading}
                aria-label="Type your question"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isLoading}
                className="p-2.5 rounded-full flex items-center justify-center transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  backgroundColor: inputValue.trim()
                    ? COLORS.accent
                    : COLORS.borderSubtle,
                  color: inputValue.trim() ? "#FFFFFF" : COLORS.textMuted,
                }}
                aria-label="Send message"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
            <p
              className="mt-2 text-center text-[10px]"
              style={{ color: COLORS.textMuted }}
            >
              AI responses may contain errors. Verify important info.
            </p>
          </form>
        </div>
      )}
    </>
  )
}
