import { API_BASE_URL } from "./apiBase"

const apiKey = (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined) || "AIzaSyDJcPwFraN-ebK97Y19XW9HbZLlsk64TZ0"
const projectId = (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined) || "ahub-e0257"

function requireApiKey() {
  return apiKey
}

async function firebaseRequest<T>(method: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/${method}?key=${encodeURIComponent(requireApiKey())}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    const code = String(result?.error?.message || "FIREBASE_AUTH_ERROR")
    const messages: Record<string, string> = {
      EMAIL_EXISTS: "An account with this email already exists. Sign in or reset your password.",
      INVALID_PASSWORD: "The password is incorrect.",
      EMAIL_NOT_FOUND: "No Firebase account was found for this email.",
      INVALID_LOGIN_CREDENTIALS: "Email or password is incorrect.",
      USER_DISABLED: "This account has been disabled.",
      TOO_MANY_ATTEMPTS_TRY_LATER: "Too many attempts. Please try again later.",
      EXPIRED_OOB_CODE: "This email link has expired. Request a new one.",
      INVALID_OOB_CODE: "This email link is invalid or has already been used.",
      WEAK_PASSWORD: "Choose a stronger password with at least 8 characters.",
    }
    throw new Error(messages[code] || "Firebase Authentication could not complete the request (" + code + ").")
  }
  return result as T
}

export interface FirebaseIdentity {
  localId: string
  idToken: string
  refreshToken?: string
  email: string
  expiresIn?: string
}

export async function firebaseRegister(email: string, password: string) {
  try {
    return await firebaseRequest<FirebaseIdentity>("accounts:signUp", { email: email.trim().toLowerCase(), password, returnSecureToken: true })
  } catch (error) {
    // Allow a registration retry to link an existing Firebase identity to D1 after a network interruption.
    if (error instanceof Error && error.message.includes("already exists")) return firebaseSignIn(email, password)
    throw error
  }
}

export async function firebaseSignIn(email: string, password: string) {
  return firebaseRequest<FirebaseIdentity>("accounts:signInWithPassword", { email: email.trim().toLowerCase(), password, returnSecureToken: true })
}

export async function firebaseSendVerification(idToken: string) {
  return firebaseRequest<{ email: string }>("accounts:sendOobCode", { requestType: "VERIFY_EMAIL", idToken })
}

export async function firebaseResendVerification(email: string, password: string) {
  const identity = await firebaseSignIn(email, password)
  await firebaseSendVerification(identity.idToken)
  return identity.email
}

export async function firebaseVerifyEmail(oobCode: string) {
  return firebaseRequest<{ email: string; idToken?: string }>("accounts:update", { oobCode })
}

export async function firebaseSendPasswordReset(email: string) {
  return firebaseRequest<{ email: string }>("accounts:sendOobCode", { requestType: "PASSWORD_RESET", email: email.trim().toLowerCase() })
}

export async function firebaseResetPassword(oobCode: string, newPassword: string) {
  return firebaseRequest<{ email: string; idToken?: string }>("accounts:resetPassword", { oobCode, newPassword })
}

export async function firebaseLookup(idToken: string) {
  const result = await firebaseRequest<{ users?: Array<{ localId: string; email: string; emailVerified: boolean }> }>("accounts:lookup", { idToken })
  return result.users?.[0] || null
}

export async function exchangeFirebaseToken(idToken: string, mode: "register" | "login" | "password-reset", profile?: Record<string, unknown>) {
  const response = await fetch(`${API_BASE_URL}/api/auth/firebase/${mode}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken, ...(mode === "login" ? { portal: profile?.portal } : profile ? { profile } : {}) }),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.message || "AHub could not verify your Firebase account.")
  return result as { token?: string; user?: { id: string; fullName: string; email: string; portal: string; role: string }; message?: string; verificationRequired?: boolean }
}
