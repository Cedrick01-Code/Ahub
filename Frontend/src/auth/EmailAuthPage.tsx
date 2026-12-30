import React, { useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { PORTAL_CONFIGS, PortalType } from "../shared"
import { exchangeFirebaseToken, firebaseResetPassword, firebaseResendVerification, firebaseSendPasswordReset, firebaseSignIn, firebaseVerifyEmail } from "../lib/firebaseAuth"

export function EmailAuthPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const path = location.pathname
  const token = new URLSearchParams(location.search).get("oobCode") || new URLSearchParams(location.search).get("token") || ""
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [currentPassword, setCurrentPassword] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true); setError(""); setMessage("")
    try {
      if (path === "/verify-email") {
        const result = await firebaseVerifyEmail(token)
        setMessage("Your Firebase email address is verified. Return to your AHub portal and sign in.")
      } else if (path === "/reset-password") {
        if (!token) throw new Error("The password reset link is missing or invalid.")
        const result = await firebaseResetPassword(token, password)
        const identity = await firebaseSignIn(result.email, password)
        const exchanged = await exchangeFirebaseToken(identity.idToken, "password-reset")
        if (exchanged.token && exchanged.user) {
          localStorage.setItem("ahub_token", exchanged.token)
          localStorage.setItem("ahub_user", JSON.stringify(exchanged.user))
          const destination = PORTAL_CONFIGS[exchanged.user.portal as PortalType]?.appPath || "/sign-in"
          navigate(destination, { replace: true })
          return
        }
        setMessage("Password updated. Please sign in again.")
      } else if (path === "/resend-verification") {
        await firebaseResendVerification(email, currentPassword)
        setMessage("A new Firebase verification link has been sent. Check your inbox and spam folder.")
      } else {
        await firebaseSendPasswordReset(email)
        setMessage("If a Firebase account exists for this email, a password-reset link has been sent.")
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to complete this request.")
    } finally { setBusy(false) }
  }

  const verify = path === "/verify-email"
  const reset = path === "/reset-password"
  return <main className="auth-page min-h-screen">
    <section className="auth-story"><div><span className="kicker light">AHub account security</span><h1>{verify ? "Verify your email" : reset ? "Create a new password" : path === "/resend-verification" ? "Resend verification" : "Reset your password"}</h1><p>Secure account access, powered by AHub and Cloudflare.</p></div></section>
    <section className="auth-form-wrap"><div className="auth-form">
      <button className="back-link" type="button" onClick={() => navigate("/sign-in")}>← Back to sign in</button>
      <h2>{verify ? "Email verification" : reset ? "Password reset" : path === "/resend-verification" ? "Resend verification email" : "Forgot password?"}</h2>
      {message && <div className="approval-notice-box" role="status">{message}</div>}
      {error && <div className="auth-error-banner" role="alert">{error}</div>}
      {verify && !token ? (
        <div className="space-y-4">
          <p className="auth-subtitle">If you arrived here after completing the Firebase email-verification page, return to AHub and sign in. AHub will confirm your verified status with Firebase. If you did not complete that step, open the verification link in your email first.</p>
          <button className="primary-button dark" type="button" onClick={() => navigate("/sign-in")}>Return to sign in →</button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {!verify && !reset && <label><span>Registered email address</span><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} /></label>}
          {path === "/resend-verification" && <label><span>Password</span><input type="password" autoComplete="current-password" required value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)} /></label>}
          {reset && <label><span>New password</span><input type="password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} /></label>}
          <button className="primary-button dark" type="submit" disabled={busy || (verify && !token) || (path === "/resend-verification" && !currentPassword)}>{busy ? "Please wait..." : verify ? "Verify email" : reset ? "Save new password" : path === "/resend-verification" ? "Resend verification link" : "Send reset link"} →</button>
        </form>
      )}
      {!verify && <button className="back-link mt-4" type="button" onClick={() => navigate("/forgot-password")}>Forgot password?</button>}
    </div></section>
  </main>
}
