export type OfflineExamDraft = {
  attemptId: string
  userId?: string
  examId: string
  deadlineAt: string
  questions: Array<{ _id: string; prompt: string; options?: string[]; type?: string; marks?: number; items?: string[]; leftItems?: string[] }>
  answers: Record<string, string | string[] | Record<string, string>>
  updatedAt: string
  status: "active" | "submitted" | "syncing"
}
type StoredExam = Omit<OfflineExamDraft, "answers"> & { answersCipher: string; iv: string }
const DB_NAME = "ahub-offline-exams"
const STORE = "attempts"
const AUTH_STORE = "auth"
const KEY_STORE = "crypto"
const openDb = () => new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open(DB_NAME, 3)
  request.onupgradeneeded = () => {
    if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: "attemptId" })
    if (!request.result.objectStoreNames.contains(AUTH_STORE)) request.result.createObjectStore(AUTH_STORE, { keyPath: "id" })
    if (!request.result.objectStoreNames.contains(KEY_STORE)) request.result.createObjectStore(KEY_STORE, { keyPath: "id" })
  }
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})
const toBase64 = (bytes: Uint8Array) => {
  let binary = ""
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}
const fromBase64 = (value: string) => Uint8Array.from(atob(value), (character) => character.charCodeAt(0))
let deviceKeyPromise: Promise<CryptoKey> | undefined
async function getDeviceKey(db: IDBDatabase) {
  if (!deviceKeyPromise) deviceKeyPromise = (async () => {
    const existing = await new Promise<CryptoKey | undefined>((resolve, reject) => {
      const request = db.transaction(KEY_STORE, "readonly").objectStore(KEY_STORE).get("exam-answer-key")
      request.onsuccess = () => resolve(request.result?.key)
      request.onerror = () => reject(request.error)
    })
    if (existing) return existing
    const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"])
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(KEY_STORE, "readwrite")
      tx.objectStore(KEY_STORE).put({ id: "exam-answer-key", key })
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    return key
  })()
  try { return await deviceKeyPromise } catch (error) { deviceKeyPromise = undefined; throw error }
}
async function encryptAnswers(db: IDBDatabase, answers: OfflineExamDraft["answers"]) {
  const key = await getDeviceKey(db)
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const bytes = new TextEncoder().encode(JSON.stringify(answers || {}))
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, bytes)
  return { answersCipher: toBase64(new Uint8Array(encrypted)), iv: toBase64(iv) }
}
async function decryptExam(db: IDBDatabase, value: StoredExam): Promise<OfflineExamDraft> {
  const key = await getDeviceKey(db)
  const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(value.iv) }, key, fromBase64(value.answersCipher))
  return { ...value, answers: JSON.parse(new TextDecoder().decode(decrypted)) }
}
export async function saveOfflineExam(value: OfflineExamDraft) {
  const db = await openDb()
  try {
    const encrypted = await encryptAnswers(db, value.answers)
    const { answers: _answers, ...metadata } = value
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite")
      tx.objectStore(STORE).put({ ...metadata, ...encrypted } satisfies StoredExam)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } finally { db.close() }
}
export async function getOfflineExam(attemptId: string) {
  const db = await openDb()
  try {
    const value = await new Promise<StoredExam | undefined>((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).get(attemptId)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    return value ? await decryptExam(db, value) : undefined
  } finally { db.close() }
}
export async function deleteOfflineExam(attemptId: string) {
  const db = await openDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite")
      tx.objectStore(STORE).delete(attemptId)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } finally { db.close() }
}
export async function getActiveOfflineExam(userId?: string) {
  if (!userId) return undefined
  const db = await openDb()
  try {
    const values = await new Promise<StoredExam[]>((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).getAll()
      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(request.error)
    })
    const active = values.filter((item) => item.status === "active" && item.userId === userId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    return active[0] ? await decryptExam(db, active[0]) : undefined
  } finally { db.close() }
}
export async function saveOfflineExamAuthToken(token: string, apiBase?: string, userId?: string) {
  const db = await openDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(AUTH_STORE, "readwrite")
      tx.objectStore(AUTH_STORE).put({ id: "session", token, apiBase, userId, updatedAt: new Date().toISOString() })
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } finally { db.close() }
}
export async function clearOfflineExamAuthToken() {
  const db = await openDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(AUTH_STORE, "readwrite")
      tx.objectStore(AUTH_STORE).delete("session")
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } finally { db.close() }
}

export async function encryptOfflinePayload(payload: Record<string, unknown>) {
  const db = await openDb()
  try {
    const key = await getDeviceKey(db)
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(payload)))
    return { cipher: toBase64(new Uint8Array(encrypted)), iv: toBase64(iv) }
  } finally { db.close() }
}
export async function decryptOfflinePayload(cipher: string, ivValue: string) {
  const db = await openDb()
  try {
    const key = await getDeviceKey(db)
    const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(ivValue) }, key, fromBase64(cipher))
    return JSON.parse(new TextDecoder().decode(decrypted)) as Record<string, unknown>
  } finally { db.close() }
}

export async function getPendingOfflineExamIds(userId: string) {
  if (!userId) return []
  const db = await openDb()
  try {
    const values = await new Promise<StoredExam[]>((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).getAll()
      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(request.error)
    })
    return [...new Set(values.filter((item) => item.status === "submitted" && item.userId === userId).map((item) => item.examId))]
  } finally { db.close() }
}
