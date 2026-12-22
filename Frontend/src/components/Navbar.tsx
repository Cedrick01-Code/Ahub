import React, { useState } from "react"
import { setLanguage, t, useLanguage, type SupportedLanguage } from "../lib/i18n.js"
import { NotificationBell } from "./NotificationBell"

interface NavbarProps {
  onNavigate: (path: string) => void
  variant?: "default" | "overlay"
  showNotifications?: boolean
  hidePublicLinks?: boolean
}

export const Navbar: React.FC<NavbarProps> = ({
  onNavigate,
  variant = "default",
  showNotifications = false,
  hidePublicLinks = false,
}) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const lang = useLanguage()

  const handleLangChange = (newLang: SupportedLanguage) => {
    setLanguage(newLang)
  }

  const navigate = (path: string) => {
    onNavigate(path)
    setMenuOpen(false)
  }

  return (
    <header
      className={`site-header site-header-responsive${
        variant === "overlay" ? " site-header-overlay" : ""
      }`}
    >
      <button
        className="brand"
        onClick={() => navigate("/")}
        aria-label="AHub home"
      >
        <span className="brand-mark" aria-hidden="true">🌱</span>
        <span>AHub</span>
      </button>

      <nav
        id="primary-navigation"
        className={menuOpen ? "nav open" : "nav"}
        aria-label="Primary navigation"
      >
        {!hidePublicLinks && (
          <>
            <button onClick={() => navigate("/about")}>
              {t("nav.about")}
            </button>
            <button onClick={() => navigate("/sign-in")}>
              {t("nav.signin")}
            </button>
          </>
        )}
        <button className="nav-mobile-start" onClick={() => navigate("/get-started")}>
          {t("nav.getStarted")}
        </button>
      </nav>

      <div className="header-actions">
        {showNotifications && <NotificationBell />}
        <div className="lang-switcher" role="group" aria-label={t("nav.language")}>
          <button aria-pressed={lang === "rw"} className={lang === "rw" ? "active" : ""} onClick={() => handleLangChange("rw")}>RW</button>
          <span aria-hidden="true">|</span>
          <button aria-pressed={lang === "en"} className={lang === "en" ? "active" : ""} onClick={() => handleLangChange("en")}>EN</button>
          <span aria-hidden="true">|</span>
          <button aria-pressed={lang === "fr"} className={lang === "fr" ? "active" : ""} onClick={() => handleLangChange("fr")}>FR</button>
        </div>

        <button
          className="menu-button"
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? t("nav.closeNavigation") : t("nav.toggleNavigation")}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
        >
          <span aria-hidden="true">{menuOpen ? "✕" : "☰"}</span>
        </button>
      </div>
    </header>
  )
}
