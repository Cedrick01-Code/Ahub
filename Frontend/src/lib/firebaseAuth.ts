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
  return firebaseRequest<{ email: string }>("accounts:sendOobCode", { requestType: "VERIFY_EMAIL", idToken, continueUrl: `${window.location.origin}/verify-email`, canHandleCodeInApp: false })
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


let firebaseCompatPromise: Promise<void> | null = null

async function loadFirebaseCompat() {
  const existing = (window as Window & { firebase?: any }).firebase
  if (existing?.auth) return existing
  if (!firebaseCompatPromise) {
    firebaseCompatPromise = new Promise<void>((resolve, reject) => {
      const load = (src: string) => new Promise<void>((done, fail) => {
        const script = document.createElement("script")
        script.src = src
        script.async = true
        script.dataset.ahubFirebase = "true"
        script.onload = () => done()
        script.onerror = () => fail(new Error("Google sign-in could not load Firebase. Check your internet connection and try again."))
        document.head.appendChild(script)
      })
      void (async () => {
        try {
          await load("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js")
          await load("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js")
          resolve()
        } catch (error) {
          firebaseCompatPromise = null
          reject(error)
        }
      })()
    })
  }
  await firebaseCompatPromise
  const firebase = (window as Window & { firebase?: any }).firebase
  if (!firebase?.auth) throw new Error("Firebase Google sign-in is unavailable.")
  if (!firebase.apps?.length) {
    firebase.initializeApp({
      apiKey,
      authDomain: `${projectId}.firebaseapp.com`,
      projectId,
      storageBucket: `${projectId}.firebasestorage.app`,
      messagingSenderId: "932907209116",
      appId: "1:932907209116:web:935144bc676611d1b6b859",
    })
  }
  return firebase
}

export async function firebaseSignInWithGoogle() {
  const firebase = await loadFirebaseCompat()
  const auth = firebase.auth()
  await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL)
  const provider = new firebase.auth.GoogleAuthProvider()
  provider.setCustomParameters({ prompt: "select_account" })
  try {
    const credential = await auth.signInWithPopup(provider)
    const idToken = await credential.user.getIdToken(true)
    return firebaseLookupIdentityFromToken(idToken)
  } catch (error) {
    const code = String((error as { code?: string })?.code || "")
    if (code === "auth/popup-closed-by-user") throw new Error("Google sign-in was closed before it finished.")
    if (code === "auth/popup-blocked") throw new Error("Your browser blocked the Google sign-in window. Allow pop-ups for AHub and try again.")
    if (code === "auth/unauthorized-domain") throw new Error("This AHub domain is not authorized for Firebase Google sign-in. Add it under Firebase Authentication settings.")
    if (code === "auth/account-exists-with-different-credential") throw new Error("This email already uses another sign-in method. Sign in with that method first, then link Google from account settings.")
    throw error instanceof Error ? error : new Error("Google sign-in could not be completed.")
  }
}

async function firebaseLookupIdentityFromToken(idToken: string) {
  const user = await firebaseLookup(idToken)
  if (!user) throw new Error("Google authenticated, but Firebase did not return an account profile.")
  return { localId: user.localId, idToken, email: user.email, emailVerified: user.emailVerified }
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
