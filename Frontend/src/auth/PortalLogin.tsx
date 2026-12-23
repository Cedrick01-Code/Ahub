import React, { useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import { PORTAL_CONFIGS, PortalType } from "../shared"
import { t } from "../lib/i18n.js"
import { authApi, type AuthResult } from "../lib/authApi"
import { exchangeFirebaseToken, firebaseResendVerification, firebaseSignIn, firebaseSignInWithGoogle } from "../lib/firebaseAuth"
import { PortalRegister } from "./PortalRegister"
import { PublicRegister } from "./PublicRegister"
import { PortalActivate } from "./PortalActivate"
import { getPortalWelcome } from "./portalWelcome"

export interface PortalLoginProps {
  portal: PortalType
  onSuccess: (portal: string) => void
  onNavigate: (path: string) => void
}

export const PortalLogin: React.FC<PortalLoginProps> = ({
  portal,
  onSuccess,
  onNavigate,
}) => {
  const config = PORTAL_CONFIGS[portal]
  const story = getPortalWelcome(portal, "login")
  const [contact, setContact] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resendingVerification, setResendingVerification] = useState(false)
  const [error, setError] = useState("")
  const [challengeToken, setChallengeToken] = useState("")
  const [maskedEmail, setMaskedEmail] = useState("")
  const [verificationCode, setVerificationCode] = useState("")
  const [activeTab, setActiveTab] = useState<"login" | "register" | "activate">(
    "login",
  )

  const isSecurityAdmin = portal === PortalType.NSG
  // NSG administrators are provisioned only through the secure backend bootstrap flow.
  // Keep public registration and activation unavailable on the NSG sign-in screen.
  const canCreateAccount = portal !== PortalType.NSG

  const navigateFromAuth = (path: string) => {
    if (path === config.loginPath) {
      setActiveTab("login")
      return
    }
    onNavigate(path)
  }

  // Public portals can register; only approval-based official portals expose activation.
  // NSG is bootstrap-provisioned and must remain sign-in only.
  const tabs = canCreateAccount
    ? [
        { key: "login", label: "Sign in" },
        { key: "register", label: "Create account" },
      ]
    : [{ key: "login", label: "Sign in" }]

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      let result: AuthResult
      if (contact.includes("@")) {
        const identity = await firebaseSignIn(contact, password)
        const exchanged = await exchangeFirebaseToken(identity.idToken, "login", { portal })
        result = exchanged as AuthResult
      } else {
        // Preserve phone-based login for existing legacy accounts while new accounts use Firebase email/password.
        result = await authApi<AuthResult>("/login", { role: portal, phone: contact, password })
      }

      if (result.mfaRequired && result.challengeToken) {
        setChallengeToken(result.challengeToken)
        setMaskedEmail(result.maskedEmail || "your registered email")
        return
      }

      if (result.token && result.user) {
        localStorage.setItem("ahub_token", result.token)
        localStorage.setItem("ahub_user", JSON.stringify(result.user))
        onSuccess(portal)
      } else {
        throw new Error(
          "Unable to complete sign-in. Please check your credentials.",
        )
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to sign in. Please verify your credentials.",
      )
    } finally {
      setLoading(false)
    }
  }


  const handleResendVerification = async () => {
    setError("")
    if (!contact.includes("@") || !password) {
      setError("Enter your registered email and password first, then tap Resend verification email.")
      return
    }
    setResendingVerification(true)
    try {
      const email = await firebaseResendVerification(contact, password)
      setError("A new verification link has been requested for " + email + ". Check Inbox, Spam, and All Mail.")
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to resend the verification email.")
    } finally {
      setResendingVerification(false)
    }
  }

  const handleGoogleLogin = async () => {
    setError("")
    setLoading(true)
    try {
      const identity = await firebaseSignInWithGoogle()
      const exchanged = await exchangeFirebaseToken(identity.idToken, "login", { portal })
      const result = exchanged as AuthResult
      if (!result.token || !result.user) {
        throw new Error("This Google account is not linked to the selected AHub portal. Create or link your AHub account first.")
      }
      localStorage.setItem("ahub_token", result.token)
      localStorage.setItem("ahub_user", JSON.stringify(result.user))
      onSuccess(portal)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to sign in with Google.")
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const result = await authApi<AuthResult>("/login/verify-mfa", {
        challengeToken,
        code: verificationCode.trim(),
      })
      if (!result.token || !result.user) {
        throw new Error("Unable to complete verification. Please sign in again.")
      }
      localStorage.setItem("ahub_token", result.token)
      localStorage.setItem("ahub_user", JSON.stringify(result.user))
      onSuccess(portal)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to verify the email code.")
    } finally {
      setLoading(false)
    }
  }

  if (activeTab === "register" && canCreateAccount) {
    if (portal === PortalType.FARMER || portal === PortalType.CUSTOMER) {
      return <PublicRegister onNavigate={navigateFromAuth} />
    }
    return <PortalRegister portal={portal} onNavigate={navigateFromAuth} />
  }

  if (activeTab === "activate" && canCreateAccount) {
    return (
      <PortalActivate
        portal={portal}
        onNavigate={navigateFromAuth}
        onActivated={(nextPortal: string) => {
          const nextConfig = PORTAL_CONFIGS[(nextPortal as PortalType)]
          onNavigate(nextConfig ? nextConfig.loginPath : "/get-started")
        }}
      />
    )
  }

  return (
    <div className="auth-page">
      <section className="auth-story">
        <button className="brand auth-brand" onClick={() => onNavigate("/")}>
          <span className="brand-mark">🌱</span>
          <span>AHub</span>
        </button>
        <div>
          <span className="kicker light">{story.eyebrow}</span>
          <h1>{story.title}</h1>
          <p>{story.message}</p>
        </div>
        <small>{story.footer}</small>
      </section>

      <section className="auth-form-wrap">
        <div className="auth-form">
          <button
            className="back-link"
            onClick={() => onNavigate("/get-started")}
          >
            ← Back to Choose Role
          </button>

          <div className="portal-badge-chip">
            <span className="dot" />
            <strong>{t(config.titleKey)}</strong>
          </div>

          <div className="flex gap-2 rounded-full bg-slate-100 p-1 text-sm font-medium">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() =>
                  setActiveTab(tab.key as "login" | "register" | "activate")
                }
                className={`flex-1 rounded-full px-3 py-2 transition ${
                  activeTab === tab.key
                    ? "bg-emerald-700 text-white shadow-sm"
                    : "text-slate-600 hover:bg-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <h2 className="mt-6">Sign In to {t(config.titleKey)}</h2>
          <p className="auth-subtitle">
            Enter your registered email and password to access your
            workspace.
          </p>

          {error && (
            <div className="auth-error-banner" role="alert">
              {error}
            </div>
          )}

          {challengeToken ? (
            <form onSubmit={handleVerifyMfa}>
              <p className="auth-subtitle">We sent a one-time sign-in code to <strong>{maskedEmail}</strong>. Enter it below to securely access your workspace. The code expires in 5 minutes.</p>
              <label>
                <span>Email verification code</span>
                <input type="text" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="Enter 6-digit code" value={verificationCode} onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
              </label>
              <button className="primary-button dark" type="submit" disabled={loading || verificationCode.length !== 6}>
                {loading ? "Verifying..." : "Verify email and sign in"} →
              </button>
              <button className="back-link" type="button" onClick={() => { setChallengeToken(""); setVerificationCode(""); setError(""); }}>
                ← Back to sign in
              </button>
            </form>
          ) : (
            <>
            <form onSubmit={handleLoginSubmit}>
              <label>
                <span>Email Address</span>
                <input type="text" required autoComplete="username" placeholder="name@example.com" value={contact} onChange={(e) => setContact(e.target.value)} />
              </label>
              <label>
                <span>Password</span>
                <div className="relative flex items-center">
                  <input type={showPassword ? "text" : "password"} required autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pr-10" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 text-slate-400 hover:text-slate-700 p-1 focus:outline-none" title={showPassword ? "Hide password" : "Show password"}>
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>
              <button className="primary-button dark" type="submit" disabled={loading}>
                {loading ? "Authenticating..." : isSecurityAdmin ? "Open Security Workspace" : "Sign In"} →
              </button>
              <button className="back-link mt-3" type="button" onClick={() => onNavigate("/forgot-password")}>Forgot password?</button>
              <button className="back-link mt-2" type="button" onClick={handleResendVerification} disabled={resendingVerification || loading}>{resendingVerification ? "Sending verification link..." : "Resend verification email"}</button>
            </form>
            <div className="my-4 flex items-center gap-3 text-xs text-slate-400" aria-hidden="true">
              <span className="h-px flex-1 bg-slate-200" />
              OR CONTINUE WITH
              <span className="h-px flex-1 bg-slate-200" />
            </div>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="text-lg font-bold text-blue-600" aria-hidden="true">G</span>
              {loading ? "Connecting to Google..." : "Continue with Google"}
            </button>
            </>
          )}
        </div>
      </section>
    </div>
  )
}
