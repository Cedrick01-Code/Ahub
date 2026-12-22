import React, { useEffect, useState } from "react"
import { Download, Smartphone, Monitor, X } from "lucide-react"

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
}

export function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [busy, setBusy] = useState(false)
  const [ios, setIos] = useState(false)

  useEffect(() => {
    setInstalled(isStandalone())
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent))

    const onBeforeInstall = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as InstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setInstallPrompt(null)
      setShowHelp(false)
    }
    const onDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches) setInstalled(true)
    }

    const displayMode = window.matchMedia("(display-mode: standalone)")
    displayMode.addEventListener?.("change", onDisplayModeChange)
    window.addEventListener("beforeinstallprompt", onBeforeInstall)
    window.addEventListener("appinstalled", onInstalled)

    return () => {
      displayMode.removeEventListener?.("change", onDisplayModeChange)
      window.removeEventListener("beforeinstallprompt", onBeforeInstall)
      window.removeEventListener("appinstalled", onInstalled)
    }
  }, [])

  if (installed) return null

  const install = async () => {
    if (!installPrompt) {
      setShowHelp((value) => !value)
      return
    }
    setBusy(true)
    try {
      await installPrompt.prompt()
      const choice = await installPrompt.userChoice
      if (choice.outcome === "accepted") setInstallPrompt(null)
    } catch {
      setShowHelp(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="install-app-section" aria-label="Install AHub app">
      <div className="install-app-card">
        <div className="install-app-icon" aria-hidden="true"><Download size={25} /></div>
        <div className="install-app-copy">
          <span className="install-app-eyebrow">TAKE AHUB WITH YOU</span>
          <h2>Install the AHub app</h2>
          <p>Get quick access from your phone or computer. No app store required.</p>
        </div>
        <button type="button" className="install-app-button" onClick={install} disabled={busy}>
          <Download size={18} /> {busy ? "Opening…" : "Install app"}
        </button>
      </div>

      {showHelp && (
        <div className="install-help" role="dialog" aria-label="How to install AHub">
          <button className="install-help-close" onClick={() => setShowHelp(false)} aria-label="Close install instructions"><X size={18} /></button>
          <h3>Install AHub on this device</h3>
          {ios ? (
            <p>In Safari, tap <strong>Share</strong>, choose <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</p>
          ) : (
            <p>Open your browser menu and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>. In Chrome or Edge on a computer, you can also use the install icon at the right of the address bar.</p>
          )}
          <div className="install-help-platforms"><span><Smartphone size={16} /> Phone</span><span><Monitor size={16} /> PC</span></div>
        </div>
      )}
    </section>
  )
}
