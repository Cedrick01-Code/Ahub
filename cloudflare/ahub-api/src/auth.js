import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";

const PORTALS = {
  rab: { label: "RAB Admin", parent: "nsg", approval: true, mfa: true, official: true },
  province: { label: "Province Veterinary", parent: "rab", approval: true, mfa: true, official: true },
  district: { label: "District Veterinary", parent: "province", approval: true, mfa: true, official: true },
  sector: { label: "Sector Veterinary", parent: "district", approval: true, mfa: true, official: true },
  farmer: { label: "Farmer", parent: null, approval: false, mfa: false, official: false },
  customer: { label: "Customer", parent: null, approval: false, mfa: false, official: false },
  nsg: { label: "NSG Security Admin", parent: "nsg", approval: true, mfa: false, official: true }
};
const encoder = new TextEncoder();
const now = () => new Date().toISOString();
const id = () => crypto.randomUUID();
const clean = value => typeof value === "string" ? value.trim() : "";
const sha256 = async value => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)))).map(x => x.toString(16).padStart(2, "0")).join("");
const secret = env => {
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) throw new Error("JWT_SECRET must contain at least 32 characters.");
  return encoder.encode(env.JWT_SECRET);
};
const response = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const bad = (message, status = 400) => response({ message }, status);
const jsonBody = async request => { try { return await request.json(); } catch { return null; } };

async function issueSession(user, request, env) {
  const sid = id();
  const expires = new Date(Date.now() + 7 * 86400000);
  const token = await new SignJWT({ portal: user.portal, role: user.role, tokenVersion: user.token_version || 0, sid })
    .setProtectedHeader({ alg: "HS256" }).setSubject(user.id).setIssuedAt().setExpirationTime("7d").sign(secret(env));
  await env.DB.prepare("INSERT INTO sessions (id,user_id,refresh_token_hash,status,expires_at) VALUES (?,?,?,'active',?)")
    .bind(sid, user.id, await sha256(token), expires.toISOString()).run();
  await env.DB.prepare("UPDATE users SET last_login_at=?,failed_login_attempts=0,locked_until=NULL,updated_at=? WHERE id=?")
    .bind(now(), now(), user.id).run();
  return { token, user: { id: user.id, fullName: user.full_name, email: user.email, portal: user.portal, role: user.role } };
}

async function authenticated(request, env) {
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(env));
    if (!payload.sub || !payload.sid) return null;
    const row = await env.DB.prepare(`SELECT u.id,u.full_name,u.email,u.portal,u.role,u.status,u.region_scope,u.token_version,s.id AS session_id
      FROM users u JOIN sessions s ON s.user_id=u.id
      WHERE u.id=? AND s.id=? AND s.status='active' AND s.expires_at>? LIMIT 1`)
      .bind(payload.sub, payload.sid, now()).first();
    if (!row || row.status !== "active" || Number(row.token_version || 0) !== Number(payload.tokenVersion || 0)) return null;
    return row;
  } catch { return null; }
}

async function sendMfaCode(user, env) {
  if (env.EMAIL_MFA_ENABLED !== "true" || !env.RESEND_API_KEY || !env.EMAIL_FROM) throw new Error("Email MFA is not configured. Enable Resend and set EMAIL_FROM before official accounts can sign in.");
  const challengeId = id();
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
  const expires = new Date(Date.now() + 5 * 60000).toISOString();
  await env.DB.prepare("INSERT INTO mfa_challenges (id,user_id,code_hash,expires_at,attempts) VALUES (?,?,?,?,0)")
    .bind(challengeId, user.id, await sha256(challengeId + ":" + code), expires).run();
  const mail = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: [user.email], subject: "AHub sign-in verification code", text: "Your AHub verification code is " + code + ". It expires in 5 minutes. If you did not request this code, ignore this email." })
  });
  if (!mail.ok) {
    await env.DB.prepare("DELETE FROM mfa_challenges WHERE id=?").bind(challengeId).run();
    throw new Error("Unable to deliver the verification email.");
  }
  const challengeToken = await new SignJWT({ purpose: "mfa_login", challengeId }).setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id).setIssuedAt().setExpirationTime("5m").sign(secret(env));
  return { mfaRequired: true, delivery: "email", maskedEmail: user.email.replace(/^(.{1,2}).*(@.*)$/, "$1••••$2"), challengeToken, expiresInSeconds: 300 };
}

export async function handleAuth(request, env, pathname) {
  if (!env.DB) return bad("D1 database binding is unavailable.", 503);
  const method = request.method;
  if (method === "GET" && pathname === "/api/auth/roles") {
    return response({ portals: Object.entries(PORTALS).map(([key, value]) => ({ key, label: value.label, requiresApproval: value.approval, requiresMfa: value.mfa, isOfficial: value.official })) });
  }

  if (method === "POST" && pathname === "/api/auth/register") {
    const body = await jsonBody(request);
    if (!body) return bad("A valid JSON request body is required.");
    const portal = clean(body.role).toLowerCase();
    const fullName = clean(body.fullName);
    const email = clean(body.email).toLowerCase();
    const phone = clean(body.phone);
    const password = typeof body.password === "string" ? body.password : "";
    if (!PORTALS[portal]) return bad("Unsupported portal role.");
    if (!fullName || !email || !phone) return bad("Full name, email and phone are required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("Enter a valid email address.");
    if (phone.length < 7 || phone.length > 24) return bad("Enter a valid phone number.");
    if (password.length < 8) return bad("Password must be at least 8 characters.");
    const province = clean(body.province), district = clean(body.district), sector = clean(body.sector);
    const region = clean(body.regionScope), parentRegion = clean(body.parentRegionScope);
    if (["rab","province","district","sector","nsg"].includes(portal) && !clean(body.position)) return bad("Position / Role Title is required for official accounts.");
    if (portal === "province" && (!province || region !== province)) return bad("Select a province and submit it as the account region.");
    if (portal === "district" && (!province || !district || region !== district || parentRegion !== province)) return bad("Select a province and district with a matching parent region.");
    if (portal === "sector" && (!province || !district || !sector || region !== sector || parentRegion !== district)) return bad("Select a province, district and sector with a matching parent region.");
    if (portal === "rab" && region !== "national") return bad("RAB accounts must use the national region scope.");
    if (portal === "farmer" && (!district || !sector || region !== sector || parentRegion !== district)) return bad("Select a district and sector with a matching parent region.");
    const existing = await env.DB.prepare("SELECT id FROM users WHERE email=? OR phone=? LIMIT 1").bind(email, phone).first();
    if (existing) return bad("A user with this email or phone already exists.", 409);
    const pending = await env.DB.prepare("SELECT id FROM account_requests WHERE email=? AND portal=? AND status='pending_approval' LIMIT 1").bind(email, portal).first();
    if (pending) return bad("A pending account request already exists for this user.", 409);
    const userId = id(), timestamp = now(), passwordHash = await bcrypt.hash(password, 10);
    if (portal === "farmer" || portal === "customer") {
      await env.DB.prepare(`INSERT INTO users
        (id,full_name,email,phone,password_hash,portal,role,status,region_scope,organization,position,province,district,sector,customer_type,token_version,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?,'active',?,?,?,?,?,?,?,0,?,?)`)
        .bind(userId, fullName, email, phone, passwordHash, portal, portal, region, clean(body.organization), clean(body.position), province, district, sector, clean(body.customerType), timestamp, timestamp).run();
      return response({ message: portal === "farmer" ? "Farmer account created successfully." : "Customer account created successfully.", userId, status: "active" }, 201);
    }
    const requestId = id();
    await env.DB.prepare(`INSERT INTO account_requests
      (id,full_name,email,phone,organization,position,province,district,sector,portal,role,region_scope,parent_region_scope,parent_portal,status,password_hash,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending_approval',?,?,?)`)
      .bind(requestId, fullName, email, phone, clean(body.organization), clean(body.position), province, district, sector, portal, portal, region, parentRegion, PORTALS[portal].parent, passwordHash, timestamp, timestamp).run();
    return response({ message: "Account request submitted to the parent authority for approval.", requestId, parentPortal: PORTALS[portal].parent, status: "pending_approval" }, 201);
  }

  if (method === "POST" && pathname === "/api/auth/login") {
    const body = await jsonBody(request);
    if (!body) return bad("A valid JSON request body is required.");
    const portal = clean(body.role).toLowerCase();
    const contact = clean(body.email || body.phone || body.username);
    const password = typeof body.password === "string" ? body.password : "";
    if (!PORTALS[portal]) return bad("Portal role is required.");
    if (!contact || !password) return bad("Email/phone and password are required.");
    const identifier = contact.includes("@") ? contact.toLowerCase() : contact;
    const user = await env.DB.prepare("SELECT * FROM users WHERE portal=? AND (email=? OR phone=?) LIMIT 1").bind(portal, identifier, identifier).first();
    if (!user) return bad("Invalid credentials or your account is not active.", 401);
    if (user.locked_until && new Date(user.locked_until).getTime() > Date.now()) return bad("This account is temporarily locked. Try again later.", 423);
    if (user.status !== "active") return bad("This account is not active yet. Please complete its approval process.", 403);
    if (!(await bcrypt.compare(password, user.password_hash))) {
      const attempts = Number(user.failed_login_attempts || 0) + 1;
      const lockedUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60000).toISOString() : null;
      await env.DB.prepare("UPDATE users SET failed_login_attempts=?,locked_until=?,updated_at=? WHERE id=?").bind(attempts, lockedUntil, now(), user.id).run();
      return bad(lockedUntil ? "This account is temporarily locked after five failed sign-in attempts. Try again in 15 minutes." : "Invalid credentials or your account is not active.", lockedUntil ? 423 : 401);
    }
    if (portal !== "nsg" && PORTALS[portal].mfa) {
      try { return response(await sendMfaCode(user, env)); }
      catch (error) { return bad(error.message, 503); }
    }
    return response(await issueSession(user, request, env));
  }

  if (method === "POST" && pathname === "/api/auth/login/verify-mfa") {
    const body = await jsonBody(request);
    if (!body) return bad("A valid JSON request body is required.");
    try {
      const { payload } = await jwtVerify(clean(body.challengeToken), secret(env));
      if (payload.purpose !== "mfa_login" || !payload.challengeId || !payload.sub) return bad("Invalid sign-in challenge.", 401);
      const challenge = await env.DB.prepare("SELECT * FROM mfa_challenges WHERE id=? AND user_id=? AND consumed_at IS NULL AND expires_at>? AND attempts<5")
        .bind(payload.challengeId, payload.sub, now()).first();
      if (!challenge) return bad("The sign-in challenge expired. Enter your password again.", 401);
      const supplied = await sha256(payload.challengeId + ":" + clean(body.code));
      if (supplied !== challenge.code_hash) {
        await env.DB.prepare("UPDATE mfa_challenges SET attempts=attempts+1 WHERE id=?").bind(challenge.id).run();
        return bad("Invalid or expired email verification code.", 401);
      }
      const user = await env.DB.prepare("SELECT * FROM users WHERE id=? AND status='active'").bind(payload.sub).first();
      if (!user) return bad("The account is not active.", 401);
      await env.DB.prepare("UPDATE mfa_challenges SET consumed_at=? WHERE id=? AND consumed_at IS NULL").bind(now(), challenge.id).run();
      return response(await issueSession(user, request, env));
    } catch { return bad("The sign-in challenge expired. Enter your password again.", 401); }
  }

  if (method === "GET" && pathname === "/api/auth/me") {
    const user = await authenticated(request, env);
    if (!user) return bad("A valid active session is required.", 401);
    return response({ user: { id: user.id, fullName: user.full_name, email: user.email, portal: user.portal, role: user.role, status: user.status, regionScope: user.region_scope } });
  }

  if (method === "POST" && pathname === "/api/auth/logout") {
    const user = await authenticated(request, env);
    if (!user) return bad("Session is already inactive.", 401);
    await env.DB.prepare("UPDATE sessions SET status='revoked',revoked_at=? WHERE id=? AND user_id=? AND status='active'")
      .bind(now(), user.session_id, user.id).run();
    return response({ message: "Signed out successfully." });
  }
  return null;
}
