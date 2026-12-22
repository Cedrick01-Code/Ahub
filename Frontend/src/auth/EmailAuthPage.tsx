import React, { useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { authApi } from "../lib/authApi"

export function EmailAuthPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const path = location.pathname
  const token = new URLSearchParams(location.search).get("token") || ""
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true); setError(""); setMessage("")
    try {
      if (path === "/verify-email") {
        const result = await authApi<{message:string}>("/email/verify", { token })
        setMessage(result.message)
      } else if (path === "/reset-password") {
        const result = await authApi<{message:string}>("/password/reset", { token, password })
        setMessage(result.message)
      } else {
        const result = await authApi<{message:string}>("/password/forgot", { email })
        setMessage(result.message)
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
      {verify && !token ? <p className="auth-subtitle">The verification link is missing. Request another link from your registration email.</p> : (
        <form onSubmit={submit} className="space-y-4">
          {!verify && !reset && <label><span>Registered email address</span><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} /></label>}
          {reset && <label><span>New password</span><input type="password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} /></label>}
          <button className="primary-button dark" type="submit" disabled={busy || (verify && !token)}>{busy ? "Please wait..." : verify ? "Verify email" : reset ? "Save new password" : path === "/resend-verification" ? "Resend verification link" : "Send reset link"} →</button>
        </form>
      )}
      {!verify && <button className="back-link mt-4" type="button" onClick={() => navigate("/forgot-password")}>Forgot password?</button>}
    </div></section>
  </main>
}
