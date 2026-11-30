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

  return (
    <header
      className={`site-header${
        variant === "overlay" ? " site-header-overlay" : ""
      }`}
    >
      <button
        className="brand"
        onClick={() => onNavigate("/")}
        aria-label="AHub home"
      >
        <span className="brand-mark">🌱</span>
        <span>AHub</span>
      </button>

      <nav
        className={menuOpen ? "nav open" : "nav"}
        aria-label="Primary navigation"
      >
        {!hidePublicLinks && (
          <>
            <button
              onClick={() => {
                onNavigate("/about")
                setMenuOpen(false)
              }}
            >
              {t("nav.about")}
            </button>
            <button
              onClick={() => {
                onNavigate("/sign-in")
                setMenuOpen(false)
              }}
            >
              {t("nav.signin")}
            </button>
          </>
        )}
      </nav>

      <div className="header-actions">
        {showNotifications && <NotificationBell />}
        <div className="lang-switcher" role="group" aria-label={t("nav.language")}>
          <button
            className={lang === "rw" ? "active" : ""}
            onClick={() => handleLangChange("rw")}
          >
            RW
          </button>
          <span>|</span>
          <button
            className={lang === "en" ? "active" : ""}
            onClick={() => handleLangChange("en")}
          >
            EN
          </button>
          <span>|</span>
          <button
            className={lang === "fr" ? "active" : ""}
            onClick={() => handleLangChange("fr")}
          >
            FR
          </button>
        </div>

        <button
          className="menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={t("nav.toggleNavigation")}
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </div>
    </header>
  )
}
