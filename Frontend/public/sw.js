const CACHE_NAME = "ahub-shell-v4";
const API_BASE = "https://ahub-api.ahub-api.workers.dev";
const APP_SHELL = ["/", "/manifest.webmanifest", "/icons/ahub-icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put("/", copy));
        return response;
      }).catch(async () => (await caches.match("/")) || Response.error())
    );
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request)
    if (cached) return cached
    try {
      const response = await fetch(request)
      if (response && response.ok && (request.destination === "script" || request.destination === "style" || request.destination === "image" || request.destination === "font" || request.url.includes("/assets/"))) {
        const cache = await caches.open(CACHE_NAME)
        await cache.put(request, response.clone())
      }
      return response
    } catch {
      return cached || Response.error()
    }
  })());
});

function openWorkerDb(name, version, stores) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, version);
    request.onupgradeneeded = () => {
      for (const [store, keyPath] of stores) {
        if (!request.result.objectStoreNames.contains(store)) request.result.createObjectStore(store, { keyPath });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function syncQueuedLearningRequests() {
  const authDb = await openWorkerDb("ahub-offline-exams", 3, [["attempts", "attemptId"], ["auth", "id"], ["crypto", "id"]]);
  const sessionData = await new Promise((resolve, reject) => {
    const tx = authDb.transaction(["auth", "crypto"], "readonly");
    const tokenRequest = tx.objectStore("auth").get("session");
    const keyRequest = tx.objectStore("crypto").get("exam-answer-key");
    tx.oncomplete = () => resolve({ token: tokenRequest.result?.token || "", key: keyRequest.result?.key, apiBase: tokenRequest.result?.apiBase || "", userId: tokenRequest.result?.userId || "" });
    tx.onerror = () => reject(tx.error);
  });
  authDb.close();
  const token = sessionData.token;
  const deviceKey = sessionData.key;
  const apiBase = sessionData.apiBase || API_BASE;
  if (!token) return;
  const queueDb = await openWorkerDb("ahub-learning-outbox", 1, [["requests", "key"]]);
  const items = await new Promise((resolve, reject) => {
    const request = queueDb.transaction("requests", "readonly").objectStore("requests").getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
  for (const item of items.sort((a, b) => a.capturedAt.localeCompare(b.capturedAt))) {
    if (item.status === "sent" || (item.userId && item.userId !== sessionData.userId)) continue;
    try {
      let requestBody = item.body || {};
      if (item.bodyCipher && item.bodyIv) {
        if (!deviceKey) throw new Error("Offline exam encryption key is unavailable on this device.");
        const decode = (value) => Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
        const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: decode(item.bodyIv) }, deviceKey, decode(item.bodyCipher));
        requestBody = JSON.parse(new TextDecoder().decode(decrypted));
      }
      const response = await fetch(apiBase + "/api/learning" + item.path, {
        method: item.method,
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", "Idempotency-Key": item.key },
        body: JSON.stringify(requestBody),
      });
      const responseBody = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(responseBody.message || "Exam synchronization failed (" + response.status + ").");
        if (response.status >= 500 || response.status === 429) throw error;
        if (response.status === 409 && item.method === "PUT" && String(item.path).endsWith("/answers")) {
          item.status = "sent"; item.error = "Late answer sync skipped; final submission contains saved answers."; delete item.body; delete item.bodyCipher; delete item.bodyIv;
        } else {
          item.status = "failed"; item.error = error.message;
        }
      } else {
        item.status = "sent"; delete item.error; delete item.body; delete item.bodyCipher; delete item.bodyIv;
        const pathParts = String(item.path).split("/");
        if (item.method === "POST" && pathParts[1] === "attempts" && pathParts[3] === "submit" && pathParts[2]) {
          await authDbTransactionDeleteExam(pathParts[2]);
        }
      }
    } catch (error) {
      item.status = "failed";
      item.error = String(error?.message || "Synchronization failed.");
      queueDb.close();
      throw error;
    }
    await new Promise((resolve, reject) => {
      const tx = queueDb.transaction("requests", "readwrite");
      tx.objectStore("requests").put(item);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }
  queueDb.close();
}
async function authDbTransactionDeleteExam(attemptId) {
  const db = await openWorkerDb("ahub-offline-exams", 3, [["attempts", "attemptId"], ["auth", "id"], ["crypto", "id"]]);
  await new Promise((resolve, reject) => {
    const tx = db.transaction("attempts", "readwrite");
    tx.objectStore("attempts").delete(attemptId);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
self.addEventListener("sync", (event) => {
  if (event.tag === "ahub-learning-sync") event.waitUntil(syncQueuedLearningRequests());
});
self.addEventListener("push", (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = { body: event.data?.text() || "" }; }
  event.waitUntil(self.registration.showNotification(payload.title || "AHub notification", {
    body: payload.body || payload.message || "You have a new update in AHub.",
    icon: "/icons/ahub-icon.svg",
    badge: "/icons/ahub-icon.svg",
    tag: payload.tag || "ahub-update",
    renotify: true,
    data: { url: payload.url || "/" }
  }));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (client.url.startsWith(self.location.origin) && "focus" in client) {
        await client.navigate(target);
        return client.focus();
      }
    }
    return self.clients.openWindow(target);
  })());
});
