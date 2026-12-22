
const PORTALS = {
  rab: { label: "RAB Admin", parentPortal: "nsg", requiresApproval: true, requiresMfa: true, isOfficial: true },
  province: { label: "Province Veterinary", parentPortal: "rab", requiresApproval: true, requiresMfa: true, isOfficial: true },
  district: { label: "District Veterinary", parentPortal: "province", requiresApproval: true, requiresMfa: true, isOfficial: true },
  sector: { label: "Sector Veterinary", parentPortal: "district", requiresApproval: true, requiresMfa: true, isOfficial: true },
  farmer: { label: "Farmer", parentPortal: null, requiresApproval: false, requiresMfa: false, isOfficial: false },
  customer: { label: "Customer", parentPortal: null, requiresApproval: false, requiresMfa: false, isOfficial: false },
  nsg: { label: "NSG Security Admin", parentPortal: "nsg", requiresApproval: true, requiresMfa: false, isOfficial: true }
};
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "authorization,content-type",
  "access-control-max-age": "86400"
};
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...CORS }
});
const b64u = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
const fromB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
const enc = new TextEncoder();
const decode = (v) => v?.stringValue ?? v?.integerValue ?? v?.booleanValue ?? (v?.timestampValue ? v.timestampValue : null);
const fieldsOut = (fields = {}) => Object.fromEntries(Object.entries(fields).map(([k,v]) => [k, decode(v)]));
const fieldsIn = (obj) => Object.fromEntries(Object.entries(obj).filter(([,v]) => v !== undefined).map(([k,v]) => [k,
  v === null ? { nullValue: null } : typeof v === "boolean" ? { booleanValue: v } : typeof v === "number" ? { integerValue: String(v) } : { stringValue: String(v) }
]));

function pemBytes(input) {
  let pem = String(input ?? "").trim();
  // Accept either the private_key value or a complete service-account JSON.
  if (pem.startsWith("{")) {
    const account = JSON.parse(pem);
    pem = account.private_key || "";
  }
  // Cloudflare secrets may contain literal escaped newlines or surrounding quotes.
  pem = pem.trim().replace(/^["']|["']$/g, "").replace(/\\r?\\n/g, "\n").replace(/\\\\n/g, "\n");
  const body = pem
    .replace(/-----BEGIN (?:RSA )?PRIVATE KEY-----/g, "")
    .replace(/-----END (?:RSA )?PRIVATE KEY-----/g, "")
    .replace(/\s/g, "");
  if (!body || !/^[A-Za-z0-9+/]+={0,2}$/.test(body) || body.length % 4 !== 0) {
    throw new Error("firebase_private_key_format_invalid");
  }
  try {
    return Uint8Array.from(atob(body), ch => ch.charCodeAt(0));
  } catch {
    throw new Error("firebase_private_key_base64_invalid");
  }
}
async function googleAccessToken(env) {
  if (!env.FIREBASE_PROJECT_ID || !env.FIREBASE_CLIENT_EMAIL || !env.FIREBASE_PRIVATE_KEY) throw new Error("firebase_credentials_missing");
  const now = Math.floor(Date.now() / 1000);
  const header = b64u(enc.encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const claim = b64u(enc.encode(JSON.stringify({
    iss: env.FIREBASE_CLIENT_EMAIL,
    scope: "https://www.googleapis.com/auth/datastore",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600
  })));
  const unsigned = header + "." + claim;
  const key = await crypto.subtle.importKey("pkcs8", pemBytes(env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n")), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(unsigned));
  const assertion = unsigned + "." + b64u(signature);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const code = String(data.error || "unknown").replace(/[^a-zA-Z0-9_]/g, "").slice(0, 48);
    const description = String(data.error_description || "").replace(/[^a-zA-Z0-9 .,;:_-]/g, "").slice(0, 180);
    throw new Error("google_oauth_" + response.status + ":" + code + (description ? ":" + description : ""));
  }
  if (!data.access_token) throw new Error("google_oauth_token_missing");
  return data.access_token;
}
async function firestore(env, path, options = {}) {
  const token = await googleAccessToken(env);
  const base = "https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(env.FIREBASE_PROJECT_ID) + "/databases/(default)/documents";
  const response = await fetch(base + path, {
    ...options,
    headers: { authorization: "Bearer " + token, "content-type": "application/json", ...(options.headers || {}) }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error("firestore_" + response.status);
    error.status = response.status;
    throw error;
  }
  return body;
}
async function queryUser(env, field, value, portal) {
  const body = await firestore(env, ":runQuery", {
    method: "POST",
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: "users" }],
      where: { compositeFilter: { op: "AND", filters: [
        { fieldFilter: { field: { fieldPath: field }, op: "EQUAL", value: { stringValue: value } } },
        { fieldFilter: { field: { fieldPath: "portal" }, op: "EQUAL", value: { stringValue: portal } } }
      ] } },
      limit: 1
    } })
  });
  const row = body.find(x => x.document);
  if (!row) return null;
  return { id: row.document.name.split("/").pop(), ...fieldsOut(row.document.fields) };
}
async function putDoc(env, collection, id, data, method = "POST") {
  return firestore(env, "/" + collection + "?documentId=" + encodeURIComponent(id), {
    method, body: JSON.stringify({ fields: fieldsIn(data) })
  });
}
async function getDoc(env, collection, id) {
  try {
    const doc = await firestore(env, "/" + collection + "/" + encodeURIComponent(id));
    return { id, ...fieldsOut(doc.fields) };
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
}
async function patchDoc(env, collection, id, data) {
  const mask = Object.keys(data).map(k => "updateMask.fieldPaths=" + encodeURIComponent(k)).join("&");
  return firestore(env, "/" + collection + "/" + encodeURIComponent(id) + "?" + mask, {
    method: "PATCH", body: JSON.stringify({ fields: fieldsIn(data) })
  });
}
async function jwtSign(payload, secret) {
  if (!secret || secret.length < 32) throw new Error("jwt_secret_missing");
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const head = b64u(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = b64u(enc.encode(JSON.stringify(payload)));
  const input = head + "." + body;
  return input + "." + b64u(await crypto.subtle.sign("HMAC", key, enc.encode(input)));
}
async function jwtVerify(token, secret) {
  if (!secret || secret.length < 32) throw new Error("jwt_secret_missing");
  const parts = String(token || "").split(".");
  if (parts.length !== 3) throw new Error("invalid_token");
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const valid = await crypto.subtle.verify("HMAC", key, fromB64u(parts[2]), enc.encode(parts[0] + "." + parts[1]));
  if (!valid) throw new Error("invalid_token");
  const payload = JSON.parse(new TextDecoder().decode(fromB64u(parts[1])));
  if (!payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) throw new Error("expired_token");
  return payload;
}
function randomId() {
  return crypto.randomUUID().replace(/-/g, "");
}
async function passwordHash(password, salt = b64u(crypto.getRandomValues(new Uint8Array(16)))) {
  const material = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: fromB64u(salt), iterations: 210000, hash: "SHA-256" }, material, 256);
  return "pbkdf2$210000$" + salt + "$" + b64u(bits);
}
async function passwordVerify(password, stored) {
  if (!stored || !stored.startsWith("pbkdf2$")) return false;
  const parts = stored.split("$");
  const material = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: fromB64u(parts[2]), iterations: Number(parts[1]), hash: "SHA-256" }, material, 256);
  const actual = new Uint8Array(bits), wanted = fromB64u(parts[3]);
  return actual.length === wanted.length && actual.every((v, i) => v === wanted[i]);
}
async function sha256(value) {
  return b64u(await crypto.subtle.digest("SHA-256", enc.encode(value)));
}
function publicUser(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}
async function authUser(request, env) {
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const payload = await jwtVerify(token, env.JWT_SECRET);
  if (payload.typ !== "access" || !payload.sid || !payload.sub) throw new Error("invalid_token");
  const session = await getDoc(env, "sessions", payload.sid);
  if (!session || session.status !== "active" || session.userId !== payload.sub || Number(session.expiresAt || 0) <= Date.now()) throw new Error("session_inactive");
  const user = await getDoc(env, "users", payload.sub);
  if (!user || user.status !== "active" || user.portal !== payload.portal) throw new Error("user_inactive");
  return user;
}
async function createSession(user, env) {
  const sid = randomId();
  const refreshToken = randomId() + randomId();
  const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;
  await putDoc(env, "sessions", sid, { userId: user.id, status: "active", refreshHash: await sha256(refreshToken), expiresAt, createdAt: new Date().toISOString() });
  const accessToken = await jwtSign({ typ: "access", sub: user.id, sid, portal: user.portal, iat: Math.floor(Date.now()/1000), exp: Math.floor(Date.now()/1000) + 900 }, env.JWT_SECRET);
  return { accessToken, refreshToken, sessionId: sid, expiresIn: 900, tokenType: "Bearer" };
}
async function handleAuth(request, env, url) {
  if (request.method === "GET" && url.pathname === "/api/auth/roles") {
    return json({ portals: Object.entries(PORTALS).map(([key, value]) => ({ key, ...value })) });
  }
  if (request.method === "POST" && url.pathname === "/api/auth/register") {
    const data = await request.json().catch(() => ({}));
    const portal = String(data.role || data.portal || "").trim().toLowerCase();
    const fullName = String(data.fullName || "").trim();
    const email = String(data.email || "").trim().toLowerCase();
    const phone = String(data.phone || "").trim();
    const password = typeof data.password === "string" ? data.password : "";
    if (!PORTALS[portal]) return json({ message: "Unsupported portal role." }, 400);
    if (portal === "nsg") return json({ message: "NSG accounts must be provisioned by an authorized administrator; public registration is disabled." }, 403);
    if (!fullName || !email || !phone || password.length < 8 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.length < 7 || phone.length > 24) {
      return json({ message: "Provide a valid full name, email, phone and password (at least 8 characters)." }, 400);
    }
    if (await queryUser(env, "email", email, portal) || await queryUser(env, "phone", phone, portal)) return json({ message: "An account with this email or phone already exists for this portal." }, 409);
    const common = {
      fullName, email, phone, passwordHash: await passwordHash(password), portal, role: portal,
      regionScope: String(data.regionScope || "").trim(), organization: String(data.organization || "").trim(),
      position: String(data.position || "").trim(), province: String(data.province || "").trim(),
      district: String(data.district || "").trim(), sector: String(data.sector || "").trim(),
      status: portal === "farmer" || portal === "customer" ? "active" : "pending_approval",
      tokenVersion: 0, failedLoginAttempts: 0, createdAt: new Date().toISOString()
    };
    if (PORTALS[portal].isOfficial) {
      return json({ message: "Official account requests must be submitted through the existing approval workflow. This Worker does not yet migrate that workflow.", status: "pending_approval", migrationRequired: true }, 501);
    }
    const id = randomId();
    await putDoc(env, "users", id, common);
    return json({ message: portal === "farmer" ? "Farmer account created successfully." : "Customer account created successfully.", userId: id, status: "active" }, 201);
  }
  if (request.method === "POST" && url.pathname === "/api/auth/login") {
    const data = await request.json().catch(() => ({}));
    const portal = String(data.role || data.portal || "").trim().toLowerCase();
    const contact = String(data.email || data.phone || data.username || "").trim();
    const password = typeof data.password === "string" ? data.password : "";
    if (!PORTALS[portal] || !contact || !password) return json({ message: "Portal role, email/phone and password are required." }, 400);
    const user = await queryUser(env, contact.includes("@") ? "email" : "phone", contact.includes("@") ? contact.toLowerCase() : contact, portal);
    if (!user || !user.passwordHash || !(await passwordVerify(password, user.passwordHash))) return json({ message: "Invalid credentials or your account is not active." }, 401);
    if (user.status !== "active") return json({ message: "Invalid credentials or your account is not active." }, 403);
    if (PORTALS[portal].requiresMfa) return json({ message: "Official portal sign-in requires the existing Resend email MFA workflow, which has not yet been migrated. No MFA bypass was applied.", code: "MFA_MIGRATION_REQUIRED" }, 503);
    const tokens = await createSession(user, env);
    await patchDoc(env, "users", user.id, { lastLoginAt: new Date().toISOString(), failedLoginAttempts: 0 });
    return json({ ...tokens, user: publicUser(user) });
  }
  if (request.method === "POST" && url.pathname === "/api/auth/refresh") {
    const data = await request.json().catch(() => ({}));
    const refreshToken = String(data.refreshToken || "");
    const sid = String(data.sessionId || "");
    if (!refreshToken || !sid) return json({ message: "Refresh token and sessionId are required." }, 400);
    const session = await getDoc(env, "sessions", sid);
    if (!session || session.status !== "active" || session.expiresAt <= Date.now() || session.refreshHash !== await sha256(refreshToken)) return json({ message: "Invalid or expired refresh token." }, 401);
    const user = await getDoc(env, "users", session.userId);
    if (!user || user.status !== "active") return json({ message: "Account is not active." }, 401);
    const rotated = randomId() + randomId();
    await patchDoc(env, "sessions", sid, { refreshHash: await sha256(rotated) });
    const now = Math.floor(Date.now()/1000);
    const accessToken = await jwtSign({ typ: "access", sub: user.id, sid, portal: user.portal, iat: now, exp: now + 900 }, env.JWT_SECRET);
    return json({ accessToken, refreshToken: rotated, expiresIn: 900, tokenType: "Bearer", user: publicUser(user) });
  }
  if (request.method === "POST" && url.pathname === "/api/auth/logout") {
    const user = await authUser(request, env);
    const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const payload = await jwtVerify(token, env.JWT_SECRET);
    await patchDoc(env, "sessions", payload.sid, { status: "revoked", revokedAt: new Date().toISOString() });
    return json({ message: "Signed out successfully." });
  }
  if (request.method === "GET" && url.pathname === "/api/auth/me") {
    const user = await authUser(request, env);
    return json({ user: publicUser(user) });
  }
  return null;
}
async function databaseHealth(env) {
  const required = ["FIREBASE_PROJECT_ID", "FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY"];
  const missing = required.filter(k => !env[k]);
  if (missing.length) return { connected: false, reason: "credentials_missing", missing };
  try {
    await firestore(env, "");
    return { connected: true, database: "(default)" };
  } catch (error) {
    return { connected: false, reason: error.message || "firestore_unavailable" };
  }
}
export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    const url = new URL(request.url);
    if (request.method === "GET" && ["/", "/health", "/api/health"].includes(url.pathname)) {
      const db = await databaseHealth(env);
      const authConfigured = Boolean(env.JWT_SECRET && env.JWT_SECRET.length >= 32);
      return json({
        service: "ahub-api", platform: "cloudflare-workers",
        status: "worker_online", migrationStage: db.connected ? "firestore_connected_auth_staged" : "firestore_connection_failed",
        apiReady: db.connected && authConfigured, database: db.connected ? "connected" : "disconnected",
        authenticationConfigured: authConfigured, databaseCheck: db, timestamp: new Date().toISOString()
      }, db.connected ? 200 : 503);
    }
    try {
      const result = await handleAuth(request, env, url);
      if (result) return result;
    } catch (error) {
      const status = error.message === "jwt_secret_missing" ? 503 : error.status === 404 ? 404 : 500;
      return json({ message: status === 503 ? "Authentication is not configured. Set JWT_SECRET to a random value of at least 32 characters." : "The request could not be completed.", code: error.message || "internal_error" }, status);
    }
    return json({ message: "AHub endpoint not found.", path: url.pathname }, 404);
  }
};
