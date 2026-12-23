import { API_BASE_URL } from "./apiBase"
import { deleteOfflineExam, encryptOfflinePayload, decryptOfflinePayload } from "./offlineExamStore"

export type OutboxItem = {
  key: string
  userId?: string
  path: string
  method: string
  body?: Record<string, unknown>
  bodyCipher?: string
  bodyIv?: string
  capturedAt: string
  status: "waiting" | "sending" | "sent" | "failed"
  error?: string
}
const DB_NAME = "ahub-learning-outbox"
const STORE = "requests"

const openDb = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () =>
      request.result.createObjectStore(STORE, { keyPath: "key" })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

export const queueLearningRequest = async (
  item: Omit<OutboxItem, "status">,
) => {
  const db = await openDb()
  try {
    let userId = item.userId
    try {
      const storedUser = localStorage.getItem("ahub_user")
      const parsedUser = storedUser ? JSON.parse(storedUser) : null
      userId = userId || parsedUser?.id || parsedUser?._id
    } catch { /* A request without a local user identity remains unsynchronized until sign-in. */ }
    let stored: OutboxItem = { ...item, userId, status: "waiting" }
    if (item.path.startsWith("/attempts/") && item.body) {
      const encrypted = await encryptOfflinePayload(item.body)
      stored = { ...item, userId, body: undefined, bodyCipher: encrypted.cipher, bodyIv: encrypted.iv, status: "waiting" }
    }
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite")
      tx.objectStore(STORE).put(stored)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } finally { db.close() }
  if ("serviceWorker" in navigator) {
    void navigator.serviceWorker.ready.then((registration) => {
      const sync = (registration as ServiceWorkerRegistration & { sync?: { register: (tag: string) => Promise<void> } }).sync
      return sync?.register("ahub-learning-sync")
    }).catch(() => {})
  }
}

export const readLearningOutbox = async (): Promise<OutboxItem[]> => {
  const db = await openDb()
  try {
    const items = await new Promise<OutboxItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly")
      const request = tx.objectStore(STORE).getAll()
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    return await Promise.all(items.sort((a, b) => a.capturedAt.localeCompare(b.capturedAt)).map(async (item) => ({
      ...item,
      body: item.bodyCipher && item.bodyIv ? await decryptOfflinePayload(item.bodyCipher, item.bodyIv) : item.body || {},
    })))
  } finally { db.close() }
}

export const updateOutboxItem = async (
  key: string,
  values: Partial<OutboxItem>,
) => {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite")
    const store = tx.objectStore(STORE)
    const request = store.get(key)
    request.onsuccess = () => {
      if (request.result) store.put({ ...request.result, ...values })
    }
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

export const syncLearningOutbox = async () => {
  if (!navigator.onLine) return
  const token = localStorage.getItem("ahub_token")
  let userId: string | undefined
  try {
    const storedUser = localStorage.getItem("ahub_user")
    const parsedUser = storedUser ? JSON.parse(storedUser) : null
    userId = parsedUser?.id || parsedUser?._id
  } catch { userId = undefined }
  if (!token) return
  for (const item of await readLearningOutbox()) {
    if (item.status === "sent" || (item.userId && item.userId !== userId)) continue
    await updateOutboxItem(item.key, { status: "sending", error: undefined })
    try {
      const response = await fetch(`${API_BASE_URL}/api/learning${item.path}`, {
        method: item.method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "Idempotency-Key": item.key,
        },
        body: JSON.stringify(item.body),
      })
      const responseBody = await response.json().catch(() => ({}))
      if (!response.ok && response.status === 409 && item.method === "PUT" && /\/answers$/.test(item.path)) {
        await updateOutboxItem(item.key, { status: "sent", error: "Late answer sync skipped; final submission contains the saved answers.", body: undefined, bodyCipher: undefined, bodyIv: undefined })
        continue
      }
      if (!response.ok)
        throw new Error(
          responseBody.message || `Request failed (${response.status}).`,
        )
      if (item.method === "POST" && /\/attempts\/([^/]+)\/submit$/.test(item.path)) {
        const attemptId = item.path.match(/\/attempts\/([^/]+)\/submit$/)?.[1]
        if (attemptId) await deleteOfflineExam(attemptId)
      }
      await updateOutboxItem(item.key, { status: "sent", error: undefined, body: undefined, bodyCipher: undefined, bodyIv: undefined })
    } catch (error) {
      await updateOutboxItem(item.key, {
        status: "failed",
        error: error instanceof Error ? error.message : "Sync failed.",
      })
    }
  }
}
