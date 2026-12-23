import React, { useState, useEffect, Suspense, lazy } from "react"
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom"
import { PortalWorkspace } from "./PortalWorkspace"
import { PORTAL_CONFIGS, PortalType } from "./shared"
import { PortalLogin } from "./auth/PortalLogin"
import { PortalRegister } from "./auth/PortalRegister"
import { PortalActivate } from "./auth/PortalActivate"
import { PublicRegister } from "./auth/PublicRegister"
import { PortalQuickSignIn } from "./auth/PortalQuickSignIn"
import { EmailAuthPage } from "./auth/EmailAuthPage"
import { Navbar } from "./components/Navbar"
import { InstallAppButton } from "./components/InstallAppButton"
import { BackgroundSlideshow } from "./components/BackgroundSlideshow"
import { ChatbotWidget } from "./components/ChatbotWidget"
import { AIChat } from "./components/AIChat"
import { SectorVeterinaryDashboard } from "./portals/SectorVeterinaryDashboard"
import { StaffLayout } from "./components/StaffLayout"
import { CustomerLayout } from "./components/CustomerLayout"
import { NsgSecurityPortal } from "./portals/NsgSecurityPortal"
import { t, useLanguage } from "./lib/i18n"

import { ArrowRight, ShieldCheck, Sprout, Users, MapPin } from "lucide-react"

// Lazy-loaded pages
const SectorOverviewPage = lazy(() =>
  import("./pages/staff/SectorOverviewPage").then((m) => ({
    default: m.SectorOverviewPage,
  })),
)
const FarmersJurisdictionPage = lazy(() =>
  import("./pages/staff/FarmersJurisdictionPage").then((m) => ({
    default: m.FarmersJurisdictionPage,
  })),
)
const DailyTasksPage = lazy(() =>
  import("./pages/staff/DailyTasksPage").then((m) => ({
    default: m.DailyTasksPage,
  })),
)
const VetRequestsPage = lazy(() =>
  import("./pages/staff/VetRequestsPage").then((m) => ({
    default: m.VetRequestsPage,
  })),
)
const ReportedProblemsPage = lazy(() =>
  import("./pages/staff/ReportedProblemsPage").then((m) => ({
    default: m.ReportedProblemsPage,
  })),
)
const RegionalWeatherPage = lazy(() =>
  import("./pages/staff/RegionalWeatherPage").then((m) => ({
    default: m.RegionalWeatherPage,
  })),
)
const SectorRankingsPage = lazy(() =>
  import("./pages/staff/SectorRankingsPage").then((m) => ({
    default: m.SectorRankingsPage,
  })),
)
const AnnouncementsPublishPage = lazy(() =>
  import("./pages/staff/AnnouncementsPublishPage").then((m) => ({
    default: m.AnnouncementsPublishPage,
  })),
)
const CropsLivestockPage = lazy(() =>
  import("./pages/staff/CropsLivestockPage").then((m) => ({
    default: m.CropsLivestockPage,
  })),
)
const ExamResultsPage = lazy(() =>
  import("./pages/staff/ExamResultsPage").then((m) => ({
    default: m.ExamResultsPage,
  })),
)

const CustomerBrowsePage = lazy(() =>
  import("./pages/customer/CustomerBrowsePage").then((m) => ({
    default: m.CustomerBrowsePage,
  })),
)
const CustomerOrdersPage = lazy(() =>
  import("./pages/customer/CustomerOrdersPage").then((m) => ({
    default: m.CustomerOrdersPage,
  })),
)
const CustomerMessagesPage = lazy(() =>
  import("./pages/customer/CustomerMessagesPage").then((m) => ({
    default: m.CustomerMessagesPage,
  })),
)

const FarmerWeatherPage = lazy(() =>
  import("./pages/FarmerFullPages").then((m) => ({
    default: m.FarmerWeatherPage,
  })),
)
const FarmerPlotsPage = lazy(() =>
  import("./pages/FarmerFullPages").then((m) => ({
    default: m.FarmerPlotsPage,
  })),
)
const FarmerProductionRegisterPage = lazy(() =>
  import("./pages/FarmerFullPages").then((m) => ({
    default: m.FarmerProductionRegisterPage,
  })),
)
const FarmerTasksPage = lazy(() =>
  import("./pages/FarmerFullPages").then((m) => ({
    default: m.FarmerTasksPage,
  })),
)
const FarmerMarketPage = lazy(() =>
  import("./pages/FarmerMarketPage").then((m) => ({ default: m.FarmerMarketPage })),
)
const FarmerOrdersPage = lazy(() =>
  import("./pages/FarmerOrdersPage").then((m) => ({ default: m.FarmerOrdersPage })),
)
const FarmerMessagesPage = lazy(() =>
  import("./pages/FarmerMessagesPage").then((m) => ({ default: m.FarmerMessagesPage })),
)
const FarmerIssuesPage = lazy(() =>
  import("./pages/FarmerIssuesPage").then((m) => ({ default: m.FarmerIssuesPage })),
)
const FarmerVetVisitsPage = lazy(() =>
  import("./pages/FarmerVetVisitsPage").then((m) => ({ default: m.FarmerVetVisitsPage })),
)
const FarmerUpdatesPage = lazy(() =>
  import("./pages/FarmerFullPages").then((m) => ({
    default: m.FarmerUpdatesPage,
  })),
)
const FarmerSignOutPage = lazy(() =>
  import("./pages/FarmerFullPages").then((m) => ({
    default: m.FarmerSignOutPage,
  })),
)

const FarmerAIAssistantPage = lazy(() =>
  import("./pages/FarmerFullPages").then((m) => ({
    default: m.FarmerAIAssistantPage,
  })),
)
const FarmerCourses = lazy(() =>
  import("./portals/FarmerCourses").then((m) => ({ default: m.FarmerCourses })),
)
const FarmerCoursesPage = lazy(() =>
  import("./portals/FarmerCourses").then((m) => ({
    default: m.FarmerCoursesPage,
  })),
)
const FarmerLearningPage = lazy(() =>
  import("./pages/FarmerFullPages").then((m) => ({
    default: m.FarmerLearningPage,
  })),
)
const StaffLearningPage = lazy(() =>
  import("./pages/staff/StaffLearningPage").then((m) => ({
    default: m.StaffLearningPage,
  })),
)

const normalizeRoute = (path: string): string => {
  return path.trim().replace(/\s+/g, "-").replace(/\/+/g, "/").toLowerCase()
}

// Aliases mapping for user redesign routes
const portalAliasMap: Record<string, PortalType> = {
  "/login/rab@admin": PortalType.RAB,
  "/login/rab@aadmin": PortalType.RAB,
  "/register/rab@admin": PortalType.RAB,
  "/activate/rab@admin": PortalType.RAB,
  "/login/rab": PortalType.RAB,
  "/rab": PortalType.RAB,
  "/province-vet": PortalType.PROVINCE,
  "/province-veterinary": PortalType.PROVINCE,
  "/login/province-vet": PortalType.PROVINCE,
  "/district-vet": PortalType.DISTRICT,
  "/district-veterinary": PortalType.DISTRICT,
  "/login/district-vet": PortalType.DISTRICT,
  "/sector-vet": PortalType.SECTOR,
  "/sector-veterinary": PortalType.SECTOR,
  "/login/sector-vet": PortalType.SECTOR,
  "/sector": PortalType.SECTOR,
  "/nsgtopsec": PortalType.NSG,
  "/login/nsgtopsec": PortalType.NSG,
  "/login/nsg": PortalType.NSG,
  "/nsg": PortalType.NSG,
}

const registerAliasMap: Record<string, PortalType> = {
  "/register/rab@admin": PortalType.RAB,
  "/register/rab": PortalType.RAB,
  "/register/province-vet": PortalType.PROVINCE,
  "/register/district-vet": PortalType.DISTRICT,
  "/register/sector-vet": PortalType.SECTOR,
  "/register/nsgtopsec": PortalType.NSG,
}

const activateAliasMap: Record<string, PortalType> = {
  "/activate/rab@admin": PortalType.RAB,
  "/activate/rab": PortalType.RAB,
  "/activate/province-vet": PortalType.PROVINCE,
  "/activate/district-vet": PortalType.DISTRICT,
  "/activate/sector-vet": PortalType.SECTOR,
  "/activate/nsgtopsec": PortalType.NSG,
}

// Check if user is authenticated
function useAuth() {
  const token = localStorage.getItem("ahub_token")
  const userStr = localStorage.getItem("ahub_user")
  let user = null
  try { user = userStr ? JSON.parse(userStr) : null } catch { user = null }
  return { token, user, isAuthenticated: !!token }
}

// Protected wrapper for routes that need authentication
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/get-started" state={{ from: location }} replace />
  }

  return <>{children}</>
}

// Public routes component (no auth needed)
function PublicRoutes() {
  const navigate = useNavigate()
  const location = useLocation()
  useLanguage()
  const currentPath = location.pathname

  const handleNavigate = (path: string) => {
    navigate(path)
  }

  const handleLoginSuccess = (portal: string) => {
    const config = PORTAL_CONFIGS[(portal as PortalType)]
    navigate(config ? config.appPath : "/get-started")
  }

  const resolvedPath = normalizeRoute(currentPath)
  const session = useAuth()
  // A signed-in Farmer or Customer must stay inside their own workspace.
  // Public onboarding/login pages must not look like a logout when the PWA is reopened
  // or when a navigation control accidentally returns to a public entry route.
  const persistentPortal = session.user?.portal === "farmer" || session.user?.portal === "customer"
  const isPublicEntryRoute =
    resolvedPath === "/" ||
    resolvedPath === "/get-started" ||
    resolvedPath === "/sign-in" ||
    resolvedPath === "/register" ||
    resolvedPath === "/register/farmer" ||
    resolvedPath === "/register/customer"
  if (session.isAuthenticated && persistentPortal && isPublicEntryRoute) {
    const home = PORTAL_CONFIGS[session.user.portal as PortalType]?.appPath
    if (home) return <Navigate to={home} replace />
  }

  if (["/verify-email", "/forgot-password", "/reset-password", "/resend-verification"].includes(resolvedPath)) {
    return <EmailAuthPage />
  }

  // Farmer & Customer onboarding
  if (
    resolvedPath === "/register" ||
    resolvedPath === "/register/farmer" ||
    resolvedPath === "/register/customer" ||
    resolvedPath === "/get-started"
  ) {
    return <PublicRegister onNavigate={handleNavigate} />
  }

  if (resolvedPath === "/sign-in") {
    return (
      <PortalQuickSignIn
        onSuccess={handleLoginSuccess}
        onNavigate={handleNavigate}
      />
    )
  }

  // Official portal login routes
  const loginPortalMatch =
    Object.values(PORTAL_CONFIGS).find(
      (p) => normalizeRoute(p.loginPath) === resolvedPath,
    ) ??
    (portalAliasMap[resolvedPath]
      ? PORTAL_CONFIGS[portalAliasMap[resolvedPath]]
      : undefined)

  if (loginPortalMatch) {
    return (
      <PortalLogin
        portal={loginPortalMatch.id as PortalType}
        onSuccess={handleLoginSuccess}
        onNavigate={handleNavigate}
      />
    )
  }

  // Official portal registration routes
  const registerPortalMatch =
    Object.values(PORTAL_CONFIGS).find(
      (p) => normalizeRoute(p.registerPath) === resolvedPath,
    ) ??
    (registerAliasMap[resolvedPath]
      ? PORTAL_CONFIGS[registerAliasMap[resolvedPath]]
      : undefined)

  if (registerPortalMatch) {
    return (
      <PortalRegister
        portal={registerPortalMatch.id as PortalType}
        onNavigate={handleNavigate}
      />
    )
  }

  // Official portal activation routes
  const activatePortalMatch =
    Object.values(PORTAL_CONFIGS).find(
      (p) => normalizeRoute(p.activatePath ?? "") === resolvedPath,
    ) ??
    (activateAliasMap[resolvedPath]
      ? PORTAL_CONFIGS[activateAliasMap[resolvedPath]]
      : undefined)

  if (activatePortalMatch) {
    return (
      <PortalActivate
        portal={activatePortalMatch.id as PortalType}
        onNavigate={handleNavigate}
        onActivated={handleLoginSuccess}
      />
    )
  }

  // About Page
  if (resolvedPath === "/about") {
    return (
      <main className="info-page min-h-screen bg-slate-50 text-slate-900">
        <Navbar onNavigate={handleNavigate} />
        <BackgroundSlideshow
          className="min-h-[60vh] flex items-center"
          overlayOpacity="bg-emerald-950/75"
        >
          <div className="mx-auto max-w-5xl px-6 py-20 text-white text-center sm:text-left">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-lime-300 backdrop-blur-sm border border-white/20">
              {t("about.badge")}
            </span>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-6xl max-w-3xl leading-tight">
              {t("about.heading")}
            </h1>
            <p className="mt-6 text-lg text-slate-200 max-w-2xl leading-relaxed">
              {t("about.description")}
            </p>
            <div className="mt-8 flex flex-wrap gap-4 justify-center sm:justify-start">
              <button
                className="primary-button"
                onClick={() => handleNavigate("/get-started")}
              >
                {t("nav.getStarted")} <ArrowRight size={18} />
              </button>
              <button
                className="secondary-button"
                onClick={() => handleNavigate("/")}
              >
                {t("about.backHome")}
              </button>
            </div>
          </div>
        </BackgroundSlideshow>
        <ChatbotWidget
          position="bottom-right"
          title="AHub Assistant"
          subtitle="Ask me anything about AHub"
        />
      </main>
    )
  }

  // Landing Page
  return (
    <main className="landing-layout min-h-screen bg-slate-900 text-white flex flex-col justify-between">
      <Navbar onNavigate={handleNavigate} variant="overlay" />
      <BackgroundSlideshow
        className="flex-1 min-h-[calc(100vh-76px)] flex items-center justify-center"
        overlayOpacity="bg-slate-950/65"
      >
        <div className="mx-auto max-w-4xl px-6 py-16 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-lime-300 backdrop-blur-md border border-white/20">
            <span className="size-2 rounded-full bg-lime-400 animate-pulse" />{" "}
            {t("landing.badge")}
          </span>
          <h1 className="mt-6 text-5xl font-extrabold tracking-tight sm:text-7xl leading-tight">
            {t("landing.titleStart")}{" "}
            <em className="not-italic text-lime-300">{t("landing.titleEnd")}</em>
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-slate-200 max-w-2xl mx-auto leading-relaxed">
            {t("landing.description")}
          </p>
          <div className="mt-10 flex flex-wrap gap-4 justify-center">
            <button
              className="primary-button"
              onClick={() => handleNavigate("/get-started")}
            >
              {t("nav.getStarted")} <ArrowRight size={18} />
            </button>
            <button
              className="secondary-button"
              onClick={() => handleNavigate("/about")}
            >
              {t("nav.about")}
            </button>
          </div>
          <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm text-slate-300">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck size={18} className="text-lime-300" /> {t("landing.trustApprovals")}
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin size={18} className="text-lime-300" /> {t("landing.trustVeterinary")}
            </span>
            <span className="inline-flex items-center gap-2">
              <Sprout size={18} className="text-lime-300" /> {t("landing.trustMarketplace")}
            </span>
          </div>
        </div>
      </BackgroundSlideshow>
      <InstallAppButton />
      <ChatbotWidget
        position="bottom-right"
        title="AHub Assistant"
        subtitle="Ask me anything about AHub"
      />
    </main>
  )
}

// Protected routes component - renders based on Route matching
function ProtectedRoutes() {
  const navigate = useNavigate()

  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-600 border-t-transparent" />
        </div>
      }
    >
      <Routes>
        {/* Sector Veterinary Routes */}
        <Route
          path="/sector"
          element={<Navigate to="/sector/overview" replace />}
        />
        <Route
          path="/sector-vet/workspace"
          element={<Navigate to="/sector/overview" replace />}
        />
        <Route element={<StaffLayout portal="sector" />}>
          <Route
            path="/sector/overview"
            element={<SectorOverviewPage portal="sector" />}
          />
          <Route path="/sector/farmers" element={<FarmersJurisdictionPage />} />
          <Route
            path="/sector/tasks"
            element={<DailyTasksPage portal="sector" />}
          />
          <Route
            path="/sector/vet-requests"
            element={<VetRequestsPage portal="sector" />}
          />
          <Route path="/sector/problems" element={<ReportedProblemsPage />} />
          <Route
            path="/sector/weather"
            element={<RegionalWeatherPage portal="sector" />}
          />
          <Route
            path="/sector/rankings"
            element={<SectorRankingsPage portal="sector" />}
          />
          <Route
            path="/sector/learning"
            element={<StaffLearningPage portal="sector" />}
          />
          <Route
            path="/sector/announcements"
            element={<AnnouncementsPublishPage portal="sector" />}
          />
        </Route>

        {/* District Veterinary Routes */}
        <Route
          path="/district"
          element={<Navigate to="/district/overview" replace />}
        />
        <Route
          path="/district-vet/workspace"
          element={<Navigate to="/district/overview" replace />}
        />
        <Route element={<StaffLayout portal="district" />}>
          <Route
            path="/district/overview"
            element={<SectorOverviewPage portal="district" />}
          />
          <Route
            path="/district/farmers"
            element={<FarmersJurisdictionPage />}
          />
          <Route
            path="/district/crops-livestock"
            element={<CropsLivestockPage />}
          />
          <Route
            path="/district/tasks"
            element={<DailyTasksPage portal="district" />}
          />
          <Route path="/district/problems" element={<ReportedProblemsPage />} />
          <Route
            path="/district/weather"
            element={<RegionalWeatherPage portal="district" />}
          />
          <Route
            path="/district/rankings"
            element={<SectorRankingsPage portal="district" />}
          />
          <Route
            path="/district/learning"
            element={<StaffLearningPage portal="district" />}
          />
          <Route
            path="/district/announcements"
            element={<AnnouncementsPublishPage portal="district" />}
          />
          <Route
            path="/district/account-requests"
            element={
              <PortalWorkspace
                portal="district"
                onExit={() => navigate("/get-started")}
              />
            }
          />
        </Route>

        {/* Province Veterinary Routes */}
        <Route
          path="/province"
          element={<Navigate to="/province/overview" replace />}
        />
        <Route
          path="/province-vet/workspace"
          element={<Navigate to="/province/overview" replace />}
        />
        <Route element={<StaffLayout portal="province" />}>
          <Route
            path="/province/overview"
            element={<SectorOverviewPage portal="province" />}
          />
          <Route
            path="/province/farmers"
            element={<FarmersJurisdictionPage />}
          />
          <Route
            path="/province/crops-livestock"
            element={<CropsLivestockPage />}
          />
          <Route path="/province/problems" element={<ReportedProblemsPage />} />
          <Route
            path="/province/weather"
            element={<RegionalWeatherPage portal="province" />}
          />
          <Route
            path="/province/rankings"
            element={<SectorRankingsPage portal="province" />}
          />
          <Route
            path="/province/learning"
            element={<StaffLearningPage portal="province" />}
          />
          <Route path="/province/exam-results" element={<ExamResultsPage />} />
          <Route
            path="/province/announcements"
            element={<AnnouncementsPublishPage portal="province" />}
          />
          <Route
            path="/province/account-requests"
            element={
              <PortalWorkspace
                portal="province"
                onExit={() => navigate("/get-started")}
              />
            }
          />
        </Route>

        {/* RAB Admin Routes */}
        <Route path="/rab" element={<Navigate to="/rab/overview" replace />} />
        <Route
          path="/rab/workspace"
          element={<Navigate to="/rab/overview" replace />}
        />
        <Route element={<StaffLayout portal="rab" />}>
          <Route
            path="/rab/overview"
            element={<SectorOverviewPage portal="rab" />}
          />
          <Route path="/rab/farmers" element={<FarmersJurisdictionPage />} />
          <Route path="/rab/crops-livestock" element={<CropsLivestockPage />} />
          <Route path="/rab/problems" element={<ReportedProblemsPage />} />
          <Route
            path="/rab/weather"
            element={<RegionalWeatherPage portal="rab" />}
          />
          <Route
            path="/rab/rankings"
            element={<SectorRankingsPage portal="rab" />}
          />
          <Route path="/rab/exam-results" element={<ExamResultsPage />} />
          <Route
            path="/rab/announcements"
            element={<AnnouncementsPublishPage portal="rab" />}
          />
          <Route
            path="/rab/course-review"
            element={
              <PortalWorkspace
                portal="rab"
                onExit={() => navigate("/get-started")}
              />
            }
          />
          <Route
            path="/rab/learning"
            element={<StaffLearningPage portal="rab" />}
          />
          <Route
            path="/rab/account-requests"
            element={
              <PortalWorkspace
                portal="rab"
                onExit={() => navigate("/get-started")}
              />
            }
          />
        </Route>

        {/* NSG Security Operations Center */}
        <Route path="/nsg" element={<Navigate to="/nsg/overview" replace />} />
        <Route path="/NSGtopsec/workspace" element={<Navigate to="/nsg/overview" replace />} />
        <Route element={<StaffLayout portal="nsg" />}>
          <Route path="/nsg/overview" element={<NsgSecurityPortal />} />
          <Route path="/nsg/authorization" element={<NsgSecurityPortal />} />
          <Route path="/nsg/account-requests" element={<Navigate to="/nsg/authorization" replace />} />
          <Route path="/nsg/events" element={<NsgSecurityPortal />} />
          <Route path="/nsg/incidents" element={<NsgSecurityPortal />} />
          <Route path="/nsg/audit-logs" element={<NsgSecurityPortal />} />
          <Route path="/nsg/access-control" element={<NsgSecurityPortal />} />
          <Route path="/nsg/sessions" element={<NsgSecurityPortal />} />
          <Route path="/nsg/authentication" element={<NsgSecurityPortal />} />
          <Route path="/nsg/system-health" element={<NsgSecurityPortal />} />
          <Route path="/nsg/alerts" element={<NsgSecurityPortal />} />
          <Route path="/nsg/reports" element={<NsgSecurityPortal />} />
          <Route path="/nsg/settings" element={<NsgSecurityPortal />} />
        </Route>

        {/* Customer Marketplace Routes */}
        <Route
          path="/customer"
          element={<Navigate to="/customer/browse" replace />}
        />
        <Route element={<CustomerLayout />}>
          <Route path="/customer/browse" element={<CustomerBrowsePage />} />
          <Route path="/customer/orders" element={<CustomerOrdersPage />} />
          <Route path="/customer/messages" element={<CustomerMessagesPage />} />
        </Route>

        {/* Farmer Portal Routes */}
        <Route
          path="/farmer"
          element={<Navigate to="/farmer/plots" replace />}
        />
        <Route
          path="/farmer/production-units"
          element={<Navigate to="/farmer/plots" replace />}
        />
        <Route
          path="/farmer/production-units/register"
          element={<FarmerProductionRegisterPage />}
        />
        <Route path="/farmer/weather" element={<FarmerWeatherPage />} />
        <Route path="/farmer/plots" element={<FarmerPlotsPage />} />
        <Route path="/farmer/tasks" element={<FarmerTasksPage />} />
        <Route path="/farmer/learning" element={<FarmerLearningPage />} />
        <Route path="/farmer/market" element={<FarmerMarketPage />} />
        <Route path="/farmer/orders" element={<FarmerOrdersPage />} />
        <Route path="/farmer/messages" element={<FarmerMessagesPage />} />
        <Route path="/farmer/issues" element={<FarmerIssuesPage />} />
        <Route path="/farmer/vet-visits" element={<FarmerVetVisitsPage />} />
        <Route path="/farmer/updates" element={<FarmerUpdatesPage />} />
        <Route
          path="/farmer/ai-assistant"
          element={<FarmerAIAssistantPage />}
        />
        <Route path="/farmer/sign-out" element={<FarmerSignOutPage />} />
        <Route path="/farmer/courses" element={<FarmerCoursesPage />} />



        {/* AI Chat */}
        <Route
          path="/assistant"
          element={
            <div className="h-screen w-screen bg-[#0A1A12] p-2 md:p-4 overflow-hidden">
              <AIChat />
            </div>
          }
        />
        <Route
          path="/ai-chat"
          element={
            <div className="h-screen w-screen bg-[#0A1A12] p-2 md:p-4 overflow-hidden">
              <AIChat />
            </div>
          }
        />

        {/* Fallback Legacy Workspace */}
        <Route
          path="/portal/*"
          element={
            <PortalWorkspace
              portal="farmer"
              onExit={() => navigate("/get-started")}
            />
          }
        />

        {/* Default redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<PublicRoutes />} />
        <Route path="/about" element={<PublicRoutes />} />
        <Route path="/register" element={<PublicRoutes />} />
        <Route path="/get-started" element={<PublicRoutes />} />
        <Route path="/register/*" element={<PublicRoutes />} />
        <Route path="/sign-in" element={<PublicRoutes />} />
        <Route path="/login/*" element={<PublicRoutes />} />
        <Route path="/activate/*" element={<PublicRoutes />} />
        {/* Direct authority portal login links must be public routes. */}
        <Route path="/province-vet" element={<PublicRoutes />} />
        <Route path="/province-veterinary" element={<PublicRoutes />} />
        <Route path="/district-vet" element={<PublicRoutes />} />
        <Route path="/district-veterinary" element={<PublicRoutes />} />
        <Route path="/sector-vet" element={<PublicRoutes />} />
        <Route path="/sector-veterinary" element={<PublicRoutes />} />
        <Route path="/NSGtopsec" element={<PublicRoutes />} />
        <Route path="/nsg" element={<PublicRoutes />} />
        <Route path="/rab" element={<PublicRoutes />} />

        {/* Protected routes */}
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <ProtectedRoutes />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}
