import { useState, useEffect } from "react"
import {
  BookOpen,
  Sprout,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Search,
  CheckCircle2,
  Circle,
  Folder,
  Layers,
  FileText,
  Sparkles,
  Maximize2,
  Minimize2,
  Bell,
  X,
  RotateCw,
  BookMarked,
  Brain,
  Check,
  Zap,
  Menu,
} from "lucide-react"
import {
  generateGeminiPlotBook,
  type PlotInfo,
} from "../lib/geminiGuideGenerator"
import { operationsApi } from "../lib/operationsApi"

// Data Types for Courses and Hierarchical Syllabus Deck
export interface SlideNote {
  id: string
  title: string
  subtitle?: string
  levelLabel: string
  content: string
  keyTerms?: string[]
  codeSnippet?: string
}

export interface HierarchyNode {
  id: string
  code?: string
  title: string
  type: "module" | "topic" | "subtopic" | "slide"
  slides?: SlideNote[]
  children?: HierarchyNode[]
  completed?: boolean
}

export interface Flashcard {
  id: string
  prompt: string
  subtopicTitle: string
  answer: string
  keyTakeaway: string
  status: "NEW" | "LEARNING" | "MASTERED"
}

export interface CourseBook {
  id: string
  code: string
  title: string
  description: string
  category: "crops" | "livestock" | "engineering" | "tech"
  icon: typeof Sprout
  totalModules: number
  totalTopics: number
  readingTimeMin: number
  progressPercent: number
  hierarchy: HierarchyNode[]
  flashcards: Flashcard[]
}

// Initial Default Registered Agricultural Plot Books
const DEFAULT_PLOT_BOOKS: PlotInfo[] = [
  {
    name: "North Field",
    category: "plants",
    cropName: "Hybrid Maize (H628)",
    cropVariety: "H628",
    soilType: "Volcanic Loam",
    irrigation: "drip",
    area: "2.5",
    unit: "ha",
  },
  {
    name: "Dairy Unit 1",
    category: "animals",
    animalType: "Dairy Cattle",
    breed: "Friesian-Holstein",
    population: "14",
  },
  {
    name: "Hillside Plot B",
    category: "plants",
    cropName: "Irish Potatoes (Kinigi)",
    cropVariety: "Kinigi",
    soilType: "Volcanic Clay-Loam",
    irrigation: "rainfed",
    area: "1.2",
    unit: "ha",
  },
  {
    name: "Poultry Shed 2",
    category: "animals",
    animalType: "Poultry Layers",
    breed: "ISA Brown",
    population: "250",
  },
]

export function GuideMe({ onBack }: { onBack?: () => void }) {
  const [registeredPlotBooks, setRegisteredPlotBooks] = useState<CourseBook[]>(
    [],
  )
  const [customCropInput, setCustomCropInput] = useState<string>("")
  const [isGeneratingCustom, setIsGeneratingCustom] = useState<boolean>(false)

  const [selectedCourse, setSelectedCourse] = useState<CourseBook | null>(null)
  const [activeSlide, setActiveSlide] = useState<SlideNote | null>(null)
  const [activeNodeId, setActiveNodeId] = useState<string>("")
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(1)
  const [totalSlidesInSubtopic, setTotalSlidesInSubtopic] = useState<number>(6)

  // Interactive View Modes & Mobile Sidebar State
  const [viewMode, setViewMode] = useState<"catalog" | "reader">("catalog")
  const [readerTab, setReaderTab] = useState<"slide" | "page">("slide")
  const [focusMode, setFocusMode] = useState<boolean>(false)
  const [mobileHierarchyOpen, setMobileHierarchyOpen] = useState<boolean>(false)

  const [isStudyDeckOpen, setIsStudyDeckOpen] = useState<boolean>(false)
  const [isAiExplainOpen, setIsAiExplainOpen] = useState<boolean>(false)
  const [aiExplanationText, setAiExplanationText] = useState<string>("")

  // Hierarchy Search & Expanded Tree Nodes State
  const [hierarchySearch, setHierarchySearch] = useState<string>("")
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    "mod-1": true,
    "top-1.1": true,
    "sub-1.1.1": true,
  })
  const [completedSlideIds, setCompletedSlideIds] = useState<Set<string>>(
    new Set(["slide-1"]),
  )

  // Flashcards Study Deck State
  const [currentFlashcardIdx, setCurrentFlashcardIdx] = useState<number>(0)
  const [isFlashcardFlipped, setIsFlashcardFlipped] = useState<boolean>(false)
  const [flashcardStatuses, setFlashcardStatuses] =
    useState<Record<string, "NEW" | "LEARNING" | "MASTERED">>({})

  // Category filter state for Catalog view
  const [categoryFilter, setCategoryFilter] =
    useState<"all" | "crops" | "livestock" | "engineering">("all")
  const [catalogSearch, setCatalogSearch] = useState<string>("")

  // Fetch registered plots on mount & generate Gemini AI guidebooks for them!
  useEffect(() => {
    const loadRegisteredPlotBooks = async () => {
      try {
        const res = await operationsApi<{ data: PlotInfo[] }>("/plots")
        if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
          const generated = res.data.map((p) => generateGeminiPlotBook(p))
          setRegisteredPlotBooks(generated)
        } else {
          setRegisteredPlotBooks(
            DEFAULT_PLOT_BOOKS.map((p) => generateGeminiPlotBook(p)),
          )
        }
      } catch {
        setRegisteredPlotBooks(
          DEFAULT_PLOT_BOOKS.map((p) => generateGeminiPlotBook(p)),
        )
      }
    }
    void loadRegisteredPlotBooks()
  }, [])

  // Handle generating custom Gemini guide for any user-entered crop or animal
  const handleGenerateCustomGuide = () => {
    if (!customCropInput.trim()) return
    setIsGeneratingCustom(true)
    setTimeout(() => {
      const isAnimal =
        customCropInput.toLowerCase().includes("cattle") ||
        customCropInput.toLowerCase().includes("poultry") ||
        customCropInput.toLowerCase().includes("pig") ||
        customCropInput.toLowerCase().includes("goat") ||
        customCropInput.toLowerCase().includes("sheep") ||
        customCropInput.toLowerCase().includes("livestock")

      const customPlot: PlotInfo = {
        name: `Custom (${customCropInput})`,
        category: isAnimal ? "animals" : "plants",
        cropName: isAnimal ? undefined : customCropInput,
        animalType: isAnimal ? customCropInput : undefined,
      }
      const newBook = generateGeminiPlotBook(customPlot)
      setRegisteredPlotBooks((prev) => [newBook, ...prev])
      handleSelectCourse(newBook)
      setCustomCropInput("")
      setIsGeneratingCustom(false)
    }, 400)
  }

  // Handle course card click
  const handleSelectCourse = (course: CourseBook) => {
    setSelectedCourse(course)

    const firstSlide = findFirstSlide(course.hierarchy)
    if (firstSlide) {
      setActiveSlide(firstSlide.slide)
      setActiveNodeId(firstSlide.nodeId)
      setActiveSlideIndex(1)
      setTotalSlidesInSubtopic(firstSlide.siblingCount || 4)
    }

    const initialStatuses: Record<string, "NEW" | "LEARNING" | "MASTERED"> = {}
    course.flashcards.forEach((fc) => {
      initialStatuses[fc.id] = fc.status
    })
    setFlashcardStatuses(initialStatuses)
    setCurrentFlashcardIdx(0)
    setIsFlashcardFlipped(false)
    setMobileHierarchyOpen(false)

    setViewMode("reader")
  }

  // Find first slide helper
  const findFirstSlide = (nodes: HierarchyNode[]): {
    slide: SlideNote
    nodeId: string
    siblingCount: number
  } | null => {
    for (const node of nodes) {
      if (node.slides && node.slides.length > 0) {
        return {
          slide: node.slides[0],
          nodeId: node.id,
          siblingCount: node.slides.length,
        }
      }
      if (node.children) {
        const found = findFirstSlide(node.children)
        if (found) return found
      }
    }
    return null
  }

  // Toggle node expand/collapse
  const toggleNodeExpand = (nodeId: string) => {
    setExpandedNodes((prev) => ({ ...prev, [nodeId]: !prev[nodeId] }))
  }

  // Toggle slide completed state
  const toggleSlideComplete = (slideId: string) => {
    setCompletedSlideIds((prev) => {
      const next = new Set(prev)
      if (next.has(slideId)) {
        next.delete(slideId)
      } else {
        next.add(slideId)
      }
      return next
    })
  }

  // AI Explain concept helper
  const handleExplainConcept = (slide: SlideNote) => {
    setIsAiExplainOpen(true)
    setAiExplanationText(
      `✨ AHub AI Explanation for: "${slide.title}"\n\n` +
        `Here is a simplified breakdown for practical agricultural application:\n` +
        `1. Core Concept: ${slide.title}\n` +
        `2. Why it matters: This learning outcome guarantees operational accuracy and field readiness for your plot.\n` +
        `3. Practical Example: In daily operations, this concept ensures that soil, feeding, moisture, and crop health decisions are verified before implementation.`,
    )
  }

  // Keyboard navigation listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        viewMode === "reader" &&
        readerTab === "slide" &&
        !isStudyDeckOpen &&
        !isAiExplainOpen
      ) {
        if (e.key === "ArrowLeft") handlePrevSlide()
        else if (e.key === "ArrowRight") handleNextSlide()
      }
      if (isStudyDeckOpen && e.code === "Space") {
        e.preventDefault()
        setIsFlashcardFlipped((prev) => !prev)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [
    viewMode,
    readerTab,
    isStudyDeckOpen,
    isAiExplainOpen,
    activeSlideIndex,
    totalSlidesInSubtopic,
  ])

  const handleNextSlide = () => {
    if (activeSlideIndex < totalSlidesInSubtopic) {
      setActiveSlideIndex((prev) => prev + 1)
    }
  }

  const handlePrevSlide = () => {
    if (activeSlideIndex > 1) {
      setActiveSlideIndex((prev) => prev - 1)
    }
  }

  // Filter Catalog Books
  const filteredCatalogBooks = registeredPlotBooks.filter((c) => {
    const matchesSearch =
      !catalogSearch ||
      c.title.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      c.code.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      c.description.toLowerCase().includes(catalogSearch.toLowerCase())
    const matchesCat = categoryFilter === "all" || c.category === categoryFilter
    return matchesSearch && matchesCat
  })

  const activeDeck = selectedCourse?.flashcards || []
  const masteredCount = activeDeck.filter(
    (fc) => (flashcardStatuses[fc.id] || fc.status) === "MASTERED",
  ).length
  const learningCount = activeDeck.filter(
    (fc) => (flashcardStatuses[fc.id] || fc.status) === "LEARNING",
  ).length

  return (
    <div className="w-full bg-[#F8FAF8] text-slate-900 flex flex-col font-sans select-none">
      {/* CATALOG VIEW SCREEN */}
      {viewMode === "catalog" && (
        <div className="w-full max-w-7xl mx-auto p-3 sm:p-5 md:p-8 flex flex-col gap-5 sm:gap-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-5">
            <div className="flex items-center gap-3">
              {onBack && (
                <button
                  onClick={onBack}
                  className="p-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200 transition-colors shadow-xs"
                  title="Back"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <BookMarked className="w-6 h-6 text-[#07170F]" />
                  <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">
                    Guide Me • Registered Plot Books
                  </h1>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Gemini AI auto-generated field guidebooks for your registered
                  farm plots.
                </p>
              </div>
            </div>
          </div>

          {/* DYNAMIC GEMINI AI GUIDE GENERATOR BANNER */}
          <div className="bg-gradient-to-r from-[#07170F] via-[#0D2D1E] to-[#13422E] rounded-2xl border border-[#C6F52D]/40 p-4 sm:p-6 shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 text-white">
            <div className="flex items-start sm:items-center gap-3">
              <div className="p-3 rounded-2xl bg-[#C6F52D]/20 text-[#C6F52D] border border-[#C6F52D]/40 shrink-0">
                <Sparkles className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm sm:text-base font-bold text-white">
                    Gemini AI Plot Guidebook Generator
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-[#C6F52D] text-[#07170F] text-[10px] font-extrabold">
                    AI Powered
                  </span>
                </div>
                <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                  Type any crop or livestock species (e.g. "Avocado", "Tilapia",
                  "Irish Potato", "Pigs") to generate an end-to-end 5-level
                  field guidebook!
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto shrink-0">
              <input
                type="text"
                value={customCropInput}
                onChange={(e) => setCustomCropInput(e.target.value)}
                placeholder="Enter crop or livestock name..."
                onKeyDown={(e) =>
                  e.key === "Enter" && handleGenerateCustomGuide()
                }
                className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-xs sm:text-sm text-white placeholder-slate-300 focus:outline-none focus:border-[#C6F52D] w-full lg:w-64"
              />
              <button
                onClick={handleGenerateCustomGuide}
                disabled={isGeneratingCustom || !customCropInput.trim()}
                className="px-4 py-2.5 rounded-xl bg-[#C6F52D] hover:bg-[#b8e624] text-[#07170F] font-extrabold text-xs transition-all flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50 shadow-md"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {isGeneratingCustom ? "Generating..." : "Generate Book"}
                </span>
              </button>
            </div>
          </div>

          {/* Search & Category Filter Toolbar */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 flex flex-col md:flex-row gap-3.5 justify-between items-center shadow-xs">
            <div className="relative w-full md:w-96">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Search plot guides by crop, animal, or code..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#07170F] transition-all"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 no-scrollbar">
              {[
                { key: "all", label: "All Plot Books" },
                { key: "crops", label: "Crops & Soil" },
                { key: "livestock", label: "Livestock" },
                { key: "engineering", label: "Engineering" },
              ].map((cat) => (
                <button
                  key={cat.key}
                  onClick={() => setCategoryFilter(cat.key as any)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                    categoryFilter === cat.key
                      ? "bg-[#C6F52D] text-[#07170F] border-[#C6F52D] shadow-xs"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Course Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {filteredCatalogBooks.map((course) => {
              const IconComp = course.icon

              return (
                <div
                  key={course.id}
                  onClick={() => handleSelectCourse(course)}
                  className="group bg-white hover:bg-slate-50/80 border border-slate-200/90 hover:border-[#C6F52D] rounded-2xl p-5 sm:p-6 transition-all duration-300 flex flex-col justify-between cursor-pointer shadow-xs hover:shadow-md relative overflow-hidden"
                >
                  <div className="absolute top-0 left-0 right-0 h-1 bg-[#C6F52D] opacity-0 group-hover:opacity-100 transition-opacity" />

                  <div>
                    <div className="flex items-center justify-between mb-3.5 flex-wrap gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 font-mono text-xs font-bold text-[#07170F]">
                          {course.code}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#C6F52D]/20 text-[#07170F] text-[10px] font-extrabold border border-[#C6F52D]/40 flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-[#07170F]" /> Gemini
                          AI Plot Book
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold capitalize">
                          {course.category}
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-[11px] font-mono text-slate-600 border border-slate-200">
                        {course.progressPercent}% Complete
                      </span>
                    </div>

                    <div className="flex items-start gap-3 mb-3">
                      <div className="p-2.5 rounded-xl bg-[#C6F52D]/20 text-[#07170F] border border-[#C6F52D]/30 group-hover:scale-105 transition-transform shrink-0">
                        <IconComp className="w-6 h-6" />
                      </div>
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-900 group-hover:text-emerald-900 transition-colors leading-snug">
                        {course.title}
                      </h2>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-5 line-clamp-3">
                      {course.description}
                    </p>
                  </div>

                  <div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 mb-3.5 overflow-hidden">
                      <div
                        className="bg-[#C6F52D] h-full rounded-full transition-all duration-500"
                        style={{ width: `${course.progressPercent}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
                      <span>
                        {course.totalModules} Modules • {course.totalTopics}{" "}
                        Topics
                      </span>
                      <div className="flex items-center gap-1 font-bold text-[#07170F] group-hover:translate-x-1 transition-transform">
                        <span>Study Deck & Reader</span>
                        <ChevronRight className="w-4 h-4 text-[#07170F]" />
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* READER & SLIDE DECK WORKSPACE INTERFACE */}
      {viewMode === "reader" && selectedCourse && (
        <div className="w-full min-h-[550px] h-[calc(100vh-8rem)] max-h-[850px] rounded-2xl overflow-hidden relative border border-slate-200/90 shadow-lg bg-[#F8FAF8] flex flex-col">
          {/* Top Navigation Bar */}
          <header className="h-[56px] px-3 sm:px-6 bg-[#07170F] border-b border-slate-800 text-white flex items-center justify-between z-20 shrink-0">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                onClick={() => setViewMode("catalog")}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors border border-white/10 shrink-0"
                title="Back to Catalog"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {/* Mobile Hierarchy Toggle Button */}
              {!focusMode && (
                <button
                  onClick={() => setMobileHierarchyOpen(!mobileHierarchyOpen)}
                  className="md:hidden p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors border border-white/10 shrink-0"
                  title="Toggle Hierarchy Tree"
                >
                  <Menu className="w-4 h-4" />
                </button>
              )}

              <span className="text-xs text-slate-400 hidden sm:inline">/</span>
              <span className="px-2.5 py-1 rounded-md bg-[#C6F52D] font-mono text-xs font-extrabold text-[#07170F] shrink-0">
                {selectedCourse.code}
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 border border-white/10 text-xs font-mono text-slate-200">
                <BookOpen className="w-3.5 h-3.5 text-[#C6F52D]" />
                <span>{selectedCourse.progressPercent}% Read</span>
              </div>

              <button
                onClick={() => setFocusMode(!focusMode)}
                className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                  focusMode
                    ? "bg-[#C6F52D] text-[#07170F] border-[#C6F52D]"
                    : "bg-white/10 text-white border-white/15 hover:bg-white/20"
                }`}
                title="Toggle Focus Mode"
              >
                {focusMode ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
                <span>Focus</span>
              </button>

              <button
                onClick={() => setIsStudyDeckOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C6F52D] hover:bg-[#b8e624] text-[#07170F] text-xs font-extrabold transition-all shadow-md shrink-0"
              >
                <Layers className="w-4 h-4" />
                <span>Study Deck</span>
                <span className="px-1.5 py-0.2 rounded-full bg-[#07170F] text-white font-mono text-[10px] font-bold">
                  {selectedCourse.flashcards.length}
                </span>
              </button>
            </div>
          </header>

          {/* Main Body */}
          <div className="flex-1 flex overflow-hidden relative">
            {/* Mobile Sidebar Overlay */}
            {mobileHierarchyOpen && !focusMode && (
              <div
                className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs md:hidden"
                onClick={() => setMobileHierarchyOpen(false)}
              />
            )}

            {/* LEFT SIDEBAR: 5-LEVEL HIERARCHY TREE */}
            {!focusMode && (
              <aside
                className={`w-72 md:w-80 bg-white border-r border-slate-200 flex flex-col h-full shrink-0 z-40 transition-all duration-300 ${
                  mobileHierarchyOpen
                    ? "absolute inset-y-0 left-0 shadow-2xl"
                    : "hidden md:flex"
                }`}
              >
                <div className="p-4 border-b border-slate-200 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-md bg-[#07170F] text-[#C6F52D] flex items-center justify-center text-xs font-mono font-bold">
                        {selectedCourse.code.slice(0, 3)}
                      </div>
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {selectedCourse.code}
                      </span>
                    </div>

                    <button
                      onClick={() => setMobileHierarchyOpen(false)}
                      className="md:hidden p-1 text-slate-500 hover:text-slate-900"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <h2 className="text-xs sm:text-sm font-bold text-slate-800 leading-snug line-clamp-2">
                    {selectedCourse.title}
                  </h2>

                  <div className="relative mt-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={hierarchySearch}
                      onChange={(e) => setHierarchySearch(e.target.value)}
                      placeholder="Search hierarchy..."
                      className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#07170F]"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
                  {selectedCourse.hierarchy.map((moduleNode) => (
                    <div key={moduleNode.id} className="space-y-1">
                      <button
                        onClick={() => toggleNodeExpand(moduleNode.id)}
                        className="w-full text-left flex items-center gap-2 p-2 rounded-lg hover:bg-slate-100 text-xs font-extrabold text-slate-900 transition-colors"
                      >
                        <ChevronDown
                          className={`w-3.5 h-3.5 text-emerald-700 transition-transform ${
                            expandedNodes[moduleNode.id] ? "" : "-rotate-90"
                          }`}
                        />
                        <BookMarked className="w-4 h-4 text-emerald-800" />
                        <span className="truncate">{moduleNode.title}</span>
                      </button>

                      {expandedNodes[moduleNode.id] &&
                        moduleNode.children?.map((topicNode) => (
                          <div
                            key={topicNode.id}
                            className="pl-3 space-y-1 border-l border-slate-200 ml-3"
                          >
                            <button
                              onClick={() => toggleNodeExpand(topicNode.id)}
                              className="w-full text-left flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors"
                            >
                              <ChevronDown
                                className={`w-3 h-3 text-amber-600 transition-transform ${
                                  expandedNodes[topicNode.id]
                                    ? ""
                                    : "-rotate-90"
                                }`}
                              />
                              <Folder className="w-3.5 h-3.5 text-amber-600" />
                              <span className="truncate">
                                {topicNode.title}
                              </span>
                            </button>

                            {expandedNodes[topicNode.id] &&
                              topicNode.children?.map((subtopicNode) => (
                                <div
                                  key={subtopicNode.id}
                                  className="pl-3 space-y-1 border-l border-slate-200 ml-3"
                                >
                                  <button
                                    onClick={() =>
                                      toggleNodeExpand(subtopicNode.id)
                                    }
                                    className="w-full text-left flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-100 text-[11px] font-semibold text-slate-800 transition-colors"
                                  >
                                    <ChevronDown
                                      className={`w-3 h-3 text-slate-400 transition-transform ${
                                        expandedNodes[subtopicNode.id]
                                          ? ""
                                          : "-rotate-90"
                                      }`}
                                    />
                                    <Layers className="w-3.5 h-3.5 text-slate-500" />
                                    <span className="truncate">
                                      {subtopicNode.title}
                                    </span>
                                  </button>

                                  {expandedNodes[subtopicNode.id] &&
                                    subtopicNode.slides?.map((slide, sIdx) => {
                                      const isSelected =
                                        activeSlide?.id === slide.id
                                      const isCompleted = completedSlideIds.has(
                                        slide.id,
                                      )

                                      return (
                                        <div
                                          key={slide.id}
                                          onClick={() => {
                                            setActiveSlide(slide)
                                            setActiveNodeId(subtopicNode.id)
                                            setActiveSlideIndex(sIdx + 1)
                                            setTotalSlidesInSubtopic(
                                              subtopicNode.slides?.length || 4,
                                            )
                                            setMobileHierarchyOpen(false)
                                          }}
                                          className={`ml-3 p-2 rounded-lg text-xs flex items-center justify-between cursor-pointer transition-all border ${
                                            isSelected
                                              ? "bg-[#07170F] text-white border-[#C6F52D] font-bold shadow-xs"
                                              : "bg-transparent text-slate-600 border-transparent hover:bg-slate-100 hover:text-slate-900"
                                          }`}
                                        >
                                          <div className="flex items-center gap-2 min-w-0 pr-2">
                                            <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                            <span className="truncate">
                                              {slide.title}
                                            </span>
                                          </div>

                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation()
                                              toggleSlideComplete(slide.id)
                                            }}
                                            className="text-slate-400 hover:text-emerald-700 shrink-0"
                                          >
                                            {isCompleted ? (
                                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                            ) : (
                                              <Circle className="w-4 h-4" />
                                            )}
                                          </button>
                                        </div>
                                      )
                                    })}
                                </div>
                              ))}
                          </div>
                        ))}
                    </div>
                  ))}
                </div>
              </aside>
            )}

            {/* RIGHT WORKSPACE AREA */}
            <main className="flex-1 flex flex-col h-full min-w-0 overflow-y-auto p-3 sm:p-6 bg-[#F8FAF8] items-center">
              <div className="w-full max-w-4xl flex flex-col gap-4 sm:gap-6">
                {/* View Mode Switcher Header */}
                <div className="w-full bg-white border border-slate-200/90 rounded-2xl p-2 sm:p-2.5 flex items-center justify-between shadow-xs">
                  <div className="flex items-center gap-2 text-xs text-slate-700 font-bold px-2">
                    <Sparkles className="w-4 h-4 text-[#07170F]" />
                    <span>Slide Deck</span>
                  </div>

                  <div className="bg-slate-100 p-1 rounded-xl border border-slate-200 flex items-center gap-1">
                    <button
                      onClick={() => setReaderTab("slide")}
                      className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                        readerTab === "slide"
                          ? "bg-[#07170F] text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Slide Deck</span>
                    </button>
                    <button
                      onClick={() => setReaderTab("page")}
                      className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                        readerTab === "page"
                          ? "bg-[#07170F] text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Page View</span>
                    </button>
                  </div>
                </div>

                {/* MAIN SLIDE CONTENT CARD */}
                {activeSlide && readerTab === "slide" && (
                  <div className="w-full bg-white border border-slate-200/90 rounded-3xl p-4 sm:p-6 md:p-8 shadow-sm flex flex-col justify-between min-h-[440px] relative">
                    <div>
                      <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100 flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 rounded-md bg-slate-100 border border-slate-200 font-mono text-xs font-bold text-slate-900">
                            SLIDE {activeSlideIndex}/{totalSlidesInSubtopic}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleExplainConcept(activeSlide)}
                            className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-xs font-bold transition-all flex items-center gap-1.5"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                            <span>Explain Concept</span>
                          </button>

                          <button
                            onClick={() => toggleSlideComplete(activeSlide.id)}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 ${
                              completedSlideIds.has(activeSlide.id)
                                ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                                : "bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            {completedSlideIds.has(activeSlide.id) ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Completed</span>
                              </>
                            ) : (
                              <>
                                <Circle className="w-3.5 h-3.5" />
                                <span>Mark Complete</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="mb-5">
                        <span className="font-mono text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                          {activeSlide.levelLabel}
                        </span>
                        <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                          {activeSlide.title}
                        </h2>
                      </div>

                      <div className="bg-slate-50 text-slate-900 rounded-2xl p-4 sm:p-6 shadow-inner leading-relaxed mb-6 font-sans border border-slate-200">
                        <div className="text-xs sm:text-sm md:text-base text-slate-800 whitespace-pre-wrap font-medium">
                          {activeSlide.content}
                        </div>

                        {activeSlide.codeSnippet && (
                          <div className="mt-4">
                            {activeSlide.codeSnippet
                              .trim()
                              .startsWith("<svg") ? (
                              <div
                                className="w-full flex justify-center bg-[#07170F] p-3 rounded-xl border border-slate-800 shadow-sm"
                                dangerouslySetInnerHTML={{
                                  __html: activeSlide.codeSnippet,
                                }}
                              />
                            ) : (
                              <div className="p-4 rounded-xl bg-slate-900 text-emerald-400 font-mono text-xs overflow-x-auto border border-slate-800">
                                <pre>{activeSlide.codeSnippet}</pre>
                              </div>
                            )}
                          </div>
                        )}

                        {activeSlide.keyTerms && (
                          <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap gap-2">
                            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider self-center mr-2">
                              Mapped Concepts:
                            </span>
                            {activeSlide.keyTerms.map((term, i) => (
                              <span
                                key={i}
                                className="px-2.5 py-1 rounded-md bg-[#C6F52D]/20 text-slate-900 font-mono text-xs font-bold border border-[#C6F52D]/40"
                              >
                                {term}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom Slide Navigation Bar */}
                    <div className="bg-slate-100 border border-slate-200 rounded-2xl p-2.5 sm:p-3 flex items-center justify-between">
                      <button
                        onClick={handlePrevSlide}
                        disabled={activeSlideIndex <= 1}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                          activeSlideIndex <= 1
                            ? "opacity-40 cursor-not-allowed text-slate-400"
                            : "bg-white hover:bg-slate-200 text-slate-900 border border-slate-300"
                        }`}
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Prev</span>
                      </button>

                      <div className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 font-mono text-xs font-bold text-slate-900">
                        {activeSlideIndex} / {totalSlidesInSubtopic}
                      </div>

                      <button
                        onClick={handleNextSlide}
                        disabled={activeSlideIndex >= totalSlidesInSubtopic}
                        className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                          activeSlideIndex >= totalSlidesInSubtopic
                            ? "opacity-40 cursor-not-allowed text-slate-400"
                            : "bg-[#C6F52D] hover:bg-[#b8e624] text-[#07170F] shadow-sm"
                        }`}
                      >
                        <span>Next</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {readerTab === "page" && activeSlide && (
                  <div className="w-full bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 text-slate-900 space-y-5">
                    <div className="border-b border-slate-200 pb-4">
                      <span className="font-mono text-xs text-emerald-700 font-bold">
                        Page Document View
                      </span>
                      <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                        {activeSlide.title}
                      </h2>
                    </div>
                    <div className="bg-slate-50 p-5 rounded-2xl text-xs sm:text-sm leading-relaxed text-slate-700 whitespace-pre-wrap border border-slate-200">
                      {activeSlide.content}
                    </div>
                  </div>
                )}
              </div>
            </main>
          </div>
        </div>
      )}

      {/* FLASHCARD STUDY DECK MODAL OVERLAY */}
      {isStudyDeckOpen && selectedCourse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4"
          onClick={() => setIsStudyDeckOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-6 border-b border-slate-200 flex items-start justify-between bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#07170F] text-[#C6F52D] flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                      Study Deck & Flashcards
                    </h3>
                    <span className="px-2 py-0.5 rounded bg-slate-200 font-mono text-xs font-bold text-slate-900">
                      {selectedCourse.code}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Spaced repetition card deck built from syllabus learning
                    outcomes
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsStudyDeckOpen(false)}
                className="p-1.5 rounded-lg bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-4 sm:px-6 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-3">
                <span className="text-slate-900 font-bold">
                  Card {currentFlashcardIdx + 1} / {activeDeck.length}
                </span>
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> {masteredCount} Mastered
                </span>
                <span className="text-amber-700 font-bold flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5" /> {learningCount} Learning
                </span>
              </div>

              <div className="w-24 sm:w-32 bg-slate-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-[#07170F] h-full transition-all duration-300"
                  style={{
                    width: `${((currentFlashcardIdx + 1) / activeDeck.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="p-4 sm:p-6 flex flex-col items-center">
              {activeDeck.length > 0 && (
                <div
                  onClick={() => setIsFlashcardFlipped(!isFlashcardFlipped)}
                  className={`w-full bg-slate-50 border border-slate-200 hover:border-[#C6F52D] rounded-2xl p-6 sm:p-8 cursor-pointer transition-all duration-300 shadow-sm min-h-[240px] flex flex-col justify-between group ${
                    isFlashcardFlipped ? "bg-[#07170F] text-white" : ""
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-4">
                    <span>
                      {isFlashcardFlipped
                        ? "BACK: DETAILED ANSWER"
                        : "FRONT: PROMPT & CONCEPT"}
                    </span>
                    <div className="flex items-center gap-1 text-[#07170F] group-hover:scale-105 transition-transform">
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>Click to Flip</span>
                    </div>
                  </div>

                  <div className="my-auto text-center py-2">
                    {!isFlashcardFlipped ? (
                      <h4 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                        "{activeDeck[currentFlashcardIdx]?.prompt}"
                      </h4>
                    ) : (
                      <div className="space-y-3 text-left">
                        <p className="text-sm sm:text-base text-white leading-relaxed font-medium">
                          {activeDeck[currentFlashcardIdx]?.answer}
                        </p>
                        <div className="p-3 rounded-xl bg-white/10 border border-white/20 text-xs font-mono text-[#C6F52D]">
                          💡 Key Takeaway:{" "}
                          {activeDeck[currentFlashcardIdx]?.keyTakeaway}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-xs">
                    <span className="text-slate-500 truncate max-w-[70%]">
                      {activeDeck[currentFlashcardIdx]?.subtopicTitle}
                    </span>
                    <span className="px-2.5 py-1 rounded bg-slate-200 font-mono text-[11px] font-bold text-slate-800">
                      {flashcardStatuses[activeDeck[currentFlashcardIdx]?.id] ||
                        "NEW"}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 sm:p-6 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                onClick={() => {
                  if (currentFlashcardIdx > 0) {
                    setCurrentFlashcardIdx((prev) => prev - 1)
                    setIsFlashcardFlipped(false)
                  }
                }}
                disabled={currentFlashcardIdx === 0}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                  currentFlashcardIdx === 0
                    ? "opacity-40 cursor-not-allowed text-slate-400"
                    : "bg-white hover:bg-slate-200 text-slate-900 border border-slate-300"
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <button
                onClick={() => {
                  if (currentFlashcardIdx < activeDeck.length - 1) {
                    setCurrentFlashcardIdx((prev) => prev + 1)
                    setIsFlashcardFlipped(false)
                  }
                }}
                disabled={currentFlashcardIdx >= activeDeck.length - 1}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${
                  currentFlashcardIdx >= activeDeck.length - 1
                    ? "opacity-40 cursor-not-allowed text-slate-400"
                    : "bg-[#C6F52D] hover:bg-[#b8e624] text-[#07170F] shadow-sm"
                }`}
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI CONCEPT EXPLAINER MODAL OVERLAY */}
      {isAiExplainOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setIsAiExplainOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2 text-[#07170F]">
                <Brain className="w-5 h-5 text-blue-600" />
                <h3 className="font-extrabold text-slate-900 text-base">
                  AHub AI Concept Explainer
                </h3>
              </div>
              <button
                onClick={() => setIsAiExplainOpen(false)}
                className="text-slate-400 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-wrap bg-slate-50 p-4 rounded-2xl border border-slate-200 font-medium">
              {aiExplanationText}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsAiExplainOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#C6F52D] hover:bg-[#b8e624] text-[#07170F] font-extrabold text-xs shadow-xs"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
