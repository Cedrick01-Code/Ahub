export type OfflineExamDraft = {
  attemptId: string
  examId: string
  deadlineAt: string
  questions: Array<{ _id: string; prompt: string; options?: string[]; type?: string; marks?: number }>
  answers: Record<string, string | string[] | Record<string, string>>
  updatedAt: string
  status: "active" | "submitted" | "syncing"
}
const DB_NAME = "ahub-offline-exams"
const STORE = "attempts"
const openDb = () => new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open(DB_NAME, 1)
  request.onupgradeneeded = () => {
    if (!request.result.objectStoreNames.contains(STORE))
      request.result.createObjectStore(STORE, { keyPath: "attemptId" })
  }
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})
export async function saveOfflineExam(value: OfflineExamDraft) {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite")
    tx.objectStore(STORE).put(value)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}
export async function getOfflineExam(attemptId: string) {
  const db = await openDb()
  const value = await new Promise<OfflineExamDraft | undefined>((resolve, reject) => {
    const request = db.transaction(STORE, "readonly").objectStore(STORE).get(attemptId)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  db.close()
  return value
}
export async function deleteOfflineExam(attemptId: string) {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite")
    tx.objectStore(STORE).delete(attemptId)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

export async function getActiveOfflineExam() {
  const db = await openDb()
  const values = await new Promise<OfflineExamDraft[]>((resolve, reject) => {
    const request = db.transaction(STORE, "readonly").objectStore(STORE).getAll()
    request.onsuccess = () => resolve(request.result || [])
    request.onerror = () => reject(request.error)
  })
  db.close()
  return values.filter((item) => item.status === "active").sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
}
