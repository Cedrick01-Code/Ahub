import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify, createRemoteJWKSet } from "jose";

const firebaseJwks = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));

const PORTALS = {
  rab: { label: "RAB Admin", parent: "nsg", approval: false, mfa: false, official: true },
  province: { label: "Province Veterinary", parent: "rab", approval: false, mfa: false, official: true },
  district: { label: "District Veterinary", parent: "province", approval: false, mfa: false, official: true },
  sector: { label: "Sector Veterinary", parent: "district", approval: false, mfa: false, official: true },
  farmer: { label: "Farmer", parent: null, approval: false, mfa: false, official: false },
  customer: { label: "Customer", parent: null, approval: false, mfa: false, official: false },
  nsg: { label: "NSG Security Admin", parent: "nsg", approval: false, mfa: false, official: true }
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
async function verifyFirebaseIdentity(idToken, env) {
  const projectId = clean(env.FIREBASE_PROJECT_ID) || "ahub-e0257";
  if (!idToken || typeof idToken !== "string" || idToken.length > 12000) throw new Error("A valid Firebase ID token is required.");
  const { payload } = await jwtVerify(idToken, firebaseJwks, {
    issuer: "https://securetoken.google.com/" + projectId,
    audience: projectId,
    algorithms: ["RS256"],
    clockTolerance: 5
  });
  if (!payload.sub || typeof payload.sub !== "string" || payload.sub.length > 128) throw new Error("Invalid Firebase account identity.");
  if (typeof payload.email !== "string" || !payload.email_verified && payload.email_verified !== false) throw new Error("Firebase token does not contain a valid email.");
  return { uid: payload.sub, email: payload.email.toLowerCase(), emailVerified: payload.email_verified === true };
}
async function sendWelcomeEmail(env, user) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return false;
  try {
    await sendEmail(env, {
      to: user.email,
      subject: "Welcome to AHub",
      text: "Hello " + user.full_name + ",\n\nYour AHub " + user.portal + " account has been created. You can now sign in with your registered email and password.\n\nAHub — Rwanda agriculture and marketplace platform.",
      html: "<p>Hello " + String(user.full_name).replace(/[&<>"]/g, "") + ",</p><p>Your AHub " + user.portal + " account has been created. You can now sign in with your registered email and password.</p><p>AHub — Rwanda agriculture and marketplace platform.</p>"
    });
    return true;
  } catch (error) {
    console.error("AHub welcome email failed:", String(error?.message || error));
    return false;
  }
}


async function issueSession(user, request, env) {
  const sid = id();
  // Farmer and customer devices stay signed in for up to one year or until explicit logout/revocation.
  const persistentPortal = user.portal === "farmer" || user.portal === "customer";
  const sessionDays = persistentPortal ? 365 : 7;
  const expires = new Date(Date.now() + sessionDays * 86400000);
  const token = await new SignJWT({ portal: user.portal, role: user.role, tokenVersion: user.token_version || 0, sid })
    .setProtectedHeader({ alg: "HS256" }).setSubject(user.id).setIssuedAt().setExpirationTime(persistentPortal ? "365d" : "7d").sign(secret(env));
  await env.DB.prepare("INSERT INTO sessions (id,user_id,refresh_token_hash,status,expires_at) VALUES (?,?,?,'active',?)")
    .bind(sid, user.id, await sha256(token), expires.toISOString()).run();
  await env.DB.prepare("UPDATE users SET last_login_at=?,failed_login_attempts=0,locked_until=NULL,updated_at=? WHERE id=?")
    .bind(now(), now(), user.id).run();
  return { token, user: { id: user.id, fullName: user.full_name, email: user.email, portal: user.portal, role: user.role } };
}

export async function authenticated(request, env) {
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(env));
    if (!payload.sub || !payload.sid) return null;
    const row = await env.DB.prepare(`SELECT u.id,u.full_name,u.email,u.phone,u.portal,u.role,u.status,u.region_scope,u.organization,u.position,u.province,u.district,u.sector,u.customer_type,u.token_version,s.id AS session_id
      FROM users u JOIN sessions s ON s.user_id=u.id
      WHERE u.id=? AND s.id=? AND s.status='active' AND s.expires_at>? LIMIT 1`)
      .bind(payload.sub, payload.sid, now()).first();
    if (!row || row.status !== "active" || Number(row.token_version || 0) !== Number(payload.tokenVersion || 0)) return null;
    return row;
  } catch { return null; }
}


async function sendEmail(env, { to, subject, text, html }) {
  if (env.ENVIRONMENT === "test" && env.EMAIL_TEST_MODE === "true") return;
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) throw new Error("Email delivery is not configured. Set RESEND_API_KEY and EMAIL_FROM.");
  const mail = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, text, ...(html ? { html } : {}) })
  });
  if (!mail.ok) {
    const detail = await mail.text().catch(() => "");
    console.error("Resend delivery failed:", mail.status, detail.slice(0, 300));
    throw new Error("Unable to deliver the email. Check the Resend sender domain and Worker email settings.");
  }
}
async function issueEmailToken(env, { type, subjectId, email, subject, intro, path: linkPath, ttlMs = 30 * 60000 }) {
  const raw = Array.from(crypto.getRandomValues(new Uint8Array(32))).map(x => x.toString(16).padStart(2, "0")).join("");
  const expires = new Date(Date.now() + ttlMs).toISOString();
  await env.DB.prepare("INSERT INTO email_auth_tokens(id,subject_type,subject_id,email,token_hash,expires_at) VALUES(?,?,?,?,?,?)")
    .bind(id(), type, subjectId, email, await sha256(raw), expires).run();
  const base = (env.APP_URL || "https://ahub-e0257.web.app").replace(/\/$/, "");
  const link = base + linkPath + "?token=" + encodeURIComponent(raw);
  await sendEmail(env, {
    to: email, subject,
    text: intro + "\n\nOpen this secure link (expires " + expires + "): " + link + "\n\nIf you did not request this, ignore this email.",
    html: "<p>" + intro + "</p><p><a href=\"" + link + "\">Continue to AHub</a></p><p>This link expires in 30 minutes. If you did not request this, ignore this email.</p>"
  });
}

async function sendMfaCode(user, env) {
  if (env.EMAIL_MFA_ENABLED !== "true" || !env.RESEND_API_KEY || !env.EMAIL_FROM) throw new Error("Email MFA is not configured. Enable Resend and set EMAIL_FROM before official accounts can sign in.");
  const challengeId = id();
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
  const expires = new Date(Date.now() + 5 * 60000).toISOString();
  await env.DB.prepare("INSERT INTO mfa_challenges (id,user_id,code_hash,expires_at,attempts) VALUES (?,?,?,?,0)")
    .bind(challengeId, user.id, await sha256(challengeId + ":" + code), expires).run();
  try {
    await sendEmail(env, { to: user.email, subject: "AHub sign-in verification code", text: "Your AHub verification code is " + code + ". It expires in 5 minutes. If you did not request this code, ignore this email." });
  } catch (error) {
    await env.DB.prepare("DELETE FROM mfa_challenges WHERE id=?").bind(challengeId).run();
    throw error;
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


  if (env.ENVIRONMENT !== "test" && method === "POST" && [
    "/api/auth/register", "/api/auth/activate", "/api/auth/email/verify",
    "/api/auth/email/resend-verification", "/api/auth/password/forgot", "/api/auth/password/reset"
  ].includes(pathname)) {
    return bad("This legacy authentication endpoint is retired. Use Firebase Authentication from the AHub sign-in and registration screens.", 410);
  }

  if (method === "POST" && pathname === "/api/auth/firebase/register") {
    const body = await jsonBody(request);
    if (!body) return bad("A valid JSON request body is required.");
    let identity;
    try { identity = await verifyFirebaseIdentity(clean(body.idToken), env); }
    catch (error) { return bad(error.message || "Firebase identity could not be verified.", 401); }
    const profile = body.profile && typeof body.profile === "object" ? body.profile : {};
    const portal = clean(profile.role).toLowerCase();
    const fullName = clean(profile.fullName), phone = clean(profile.phone);
    if (!PORTALS[portal] || portal === "nsg") return bad("Choose a supported public or official portal.");
    if (!fullName || !phone || phone.length < 7 || phone.length > 24) return bad("Full name and a valid phone number are required.");
    if (clean(profile.email).toLowerCase() && clean(profile.email).toLowerCase() !== identity.email) return bad("The Firebase email does not match the registration email.", 409);
    if (["rab","province","district","sector"].includes(portal) && !clean(profile.position)) return bad("Position / Role Title is required for official accounts.");
    const province=clean(profile.province),district=clean(profile.district),sector=clean(profile.sector);
    if(portal==="province"&&!province)return bad("Select a province.");
    if(portal==="district"&&(!province||!district))return bad("Select a province and district.");
    if(portal==="sector"&&(!province||!district||!sector))return bad("Select a province, district and sector.");
    if(portal==="farmer"&&(!province||!district||!sector))return bad("Select your province, district and sector.");
    const byFirebase=await env.DB.prepare("SELECT * FROM users WHERE firebase_uid=? LIMIT 1").bind(identity.uid).first();
    if(byFirebase && byFirebase.portal!==portal)return bad("This Firebase account is already linked to a different AHub portal.",409);
    const byEmail=await env.DB.prepare("SELECT * FROM users WHERE lower(email)=lower(?) AND portal=? LIMIT 1").bind(identity.email,portal).first();
    if(byEmail && byEmail.firebase_uid && byEmail.firebase_uid!==identity.uid)return bad("This email is already linked to another Firebase identity.",409);
    const phoneOwner=await env.DB.prepare("SELECT id FROM users WHERE phone=? AND id!=? LIMIT 1").bind(phone,byEmail?.id||byFirebase?.id||"").first();
    if(phoneOwner)return bad("This phone number is already used by another AHub account.",409);
    const timestamp=now(),userId=byFirebase?.id||byEmail?.id||id();
    if(byFirebase||byEmail){
      await env.DB.prepare("UPDATE users SET firebase_uid=?,full_name=?,phone=?,email_verified=?,status=CASE WHEN status='pending_approval' THEN 'active' ELSE status END,updated_at=? WHERE id=?")
        .bind(identity.uid,fullName,phone,identity.emailVerified?1:0,timestamp,userId).run();
    }else{
      const passwordHash=await bcrypt.hash(Array.from(crypto.getRandomValues(new Uint8Array(32))).map(x=>x.toString(16).padStart(2,"0")).join(""),10);
      await env.DB.prepare("INSERT INTO users(id,firebase_uid,full_name,email,phone,password_hash,portal,role,status,region_scope,organization,position,province,district,sector,customer_type,mfa_enabled,email_verified,token_version,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?, 'active',?,?,?,?,?,?,?,0,?,0,?,?)")
        .bind(userId,identity.uid,fullName,identity.email,phone,passwordHash,portal,portal,clean(profile.regionScope),clean(profile.organization),clean(profile.position),province,district,sector,clean(profile.customerType),identity.emailVerified?1:0,timestamp,timestamp).run();
    }
    const user=await env.DB.prepare("SELECT id,full_name,email,portal FROM users WHERE id=?").bind(userId).first();
    await sendWelcomeEmail(env,user);
    return response({message:"AHub account created successfully. You can sign in immediately.",userId,portal,verificationRequired:false,emailVerified:identity.emailVerified},201);
  }

  if (method === "POST" && pathname === "/api/auth/firebase/login") {
    const body=await jsonBody(request);if(!body)return bad("A valid JSON request body is required.");
    let identity;try{identity=await verifyFirebaseIdentity(clean(body.idToken),env);}catch(error){return bad(error.message||"Firebase sign-in could not be verified.",401);}
    // Temporary onboarding policy: email verification is not required for sign-in.
    // Firebase ID tokens are still cryptographically verified and the D1 account must be active.
    const portal=clean(body.portal).toLowerCase();
    let user=await env.DB.prepare("SELECT * FROM users WHERE firebase_uid=? AND lower(email)=lower(?) AND portal=? LIMIT 1").bind(identity.uid,identity.email,portal).first();
    if(!user){
      const legacy=await env.DB.prepare("SELECT * FROM users WHERE lower(email)=lower(?) AND portal=? AND (firebase_uid IS NULL OR firebase_uid='') LIMIT 1").bind(identity.email,portal).first();
      if(legacy){
        await env.DB.prepare("UPDATE users SET firebase_uid=?,email_verified=?,updated_at=? WHERE id=? AND (firebase_uid IS NULL OR firebase_uid='')").bind(identity.uid,identity.emailVerified?1:0,now(),legacy.id).run();
        user={...legacy,firebase_uid:identity.uid,email_verified:identity.emailVerified?1:0};
      }
    }
    if(!user)return bad("Your Firebase account is not linked to this AHub portal. Complete registration first.",404);
    if(user.status!=="active")return bad("This AHub account is not active.",403);
    if(user.locked_until&&new Date(user.locked_until).getTime()>Date.now())return bad("This account is temporarily locked. Try again later.",423);
    await env.DB.prepare("UPDATE users SET email_verified=?,failed_login_attempts=0,locked_until=NULL,updated_at=? WHERE id=?").bind(identity.emailVerified?1:0,now(),user.id).run();
    const fresh={...user,email_verified:identity.emailVerified?1:0};
    return response(await issueSession(fresh,request,env));
  }

  if (method === "POST" && pathname === "/api/auth/firebase/password-reset") {
    const body=await jsonBody(request);if(!body)return bad("A valid JSON request body is required.");
    let identity;try{identity=await verifyFirebaseIdentity(clean(body.idToken),env);}catch(error){return bad(error.message||"Firebase identity could not be verified.",401);}
    if(!identity.emailVerified)return bad("Verify your email before continuing.",403);
    const user=await env.DB.prepare("SELECT * FROM users WHERE firebase_uid=? AND lower(email)=lower(?) LIMIT 1").bind(identity.uid,identity.email).first();
    if(!user)return bad("AHub account was not found.",404);
    await env.DB.prepare("UPDATE sessions SET status='revoked',revoked_at=? WHERE user_id=? AND status='active'").bind(now(),user.id).run();
    await env.DB.prepare("UPDATE users SET email_verified=1,token_version=token_version+1,updated_at=? WHERE id=?").bind(now(),user.id).run();
    const fresh={...user,token_version:Number(user.token_version||0)+1,email_verified:1};
    return response(await issueSession(fresh,request,env));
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
    if (portal === "nsg") { const actor = await authenticated(request, env); if (actor?.portal !== "nsg") return bad("Only an active NSG administrator can request another NSG account.", 403); }
    if (!fullName || !email || !phone) return bad("Full name, email and phone are required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("Enter a valid email address.");
    if (phone.length < 7 || phone.length > 24) return bad("Enter a valid phone number.");
    if (password.length < 8) return bad("Password must be at least 8 characters.");
    const province = clean(body.province), district = clean(body.district), sector = clean(body.sector);
    const region = clean(body.regionScope), parentRegion = clean(body.parentRegionScope);
    if (["rab","province","district","sector","nsg"].includes(portal) && !clean(body.position)) return bad("Position / Role Title is required for official accounts.");
    // Temporary onboarding mode: collect location metadata without enforcing parent/child hierarchy matching.
    if (portal === "province" && !province) return bad("Select a province.");
    if (portal === "district" && (!province || !district)) return bad("Select a province and district.");
    if (portal === "sector" && (!province || !district || !sector)) return bad("Select a province, district and sector.");
    if (portal === "farmer" && (!district || !sector)) return bad("Select a district and sector.");
    const existing = await env.DB.prepare("SELECT id FROM users WHERE email=? OR phone=? LIMIT 1").bind(email, phone).first();
    if (existing) return bad("A user with this email or phone already exists.", 409);
    const pending = await env.DB.prepare("SELECT id FROM account_requests WHERE email=? AND portal=? AND status='pending_approval' LIMIT 1").bind(email, portal).first();
    if (pending) return bad("A pending account request already exists for this user.", 409);
    const userId = id(), timestamp = now(), passwordHash = await bcrypt.hash(password, 10);
    // Temporary onboarding mode: every selected portal creates an active account.
    // Email verification, MFA and parent-authority approval are paused until role
    // workflows are ready. Password hashing, uniqueness and login lockout remain.
    await env.DB.prepare(`INSERT INTO users
      (id,full_name,email,phone,password_hash,portal,role,status,region_scope,organization,position,province,district,sector,customer_type,mfa_enabled,email_verified,token_version,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,'active',?,?,?,?,?,?,?,0,1,0,?,?)`)
      .bind(userId, fullName, email, phone, passwordHash, portal, portal, region, clean(body.organization), clean(body.position), province, district, sector, clean(body.customerType), timestamp, timestamp).run();
    return response({
      message: "Account created successfully. You can now sign in.",
      userId, portal, status: "active", verificationRequired: false, approvalRequired: false, mfaRequired: false
    }, 201);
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
    if (portal !== "nsg" && Number(user.email_verified || 0) !== 1) return bad("Verify your email using the Firebase verification link before signing in.", 403);
    if (!(await bcrypt.compare(password, user.password_hash))) {
      const attempts = Number(user.failed_login_attempts || 0) + 1;
      const lockedUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60000).toISOString() : null;
      await env.DB.prepare("UPDATE users SET failed_login_attempts=?,locked_until=?,updated_at=? WHERE id=?").bind(attempts, lockedUntil, now(), user.id).run();
      return bad(lockedUntil ? "This account is temporarily locked after five failed sign-in attempts. Try again in 15 minutes." : "Invalid credentials or your account is not active.", lockedUntil ? 423 : 401);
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


  if (method === "POST" && pathname === "/api/auth/email/verify") {
    const body = await jsonBody(request);
    const raw = clean(body?.token);
    if (!raw || raw.length > 256) return bad("A valid verification token is required.");
    const tokenHash = await sha256(raw);
    const token = await env.DB.prepare("SELECT * FROM email_auth_tokens WHERE token_hash=? AND consumed_at IS NULL AND expires_at>?").bind(tokenHash, now()).first();
    if (!token || !["user","account_request"].includes(token.subject_type)) return bad("This verification link is invalid or expired.", 401);
    const table = token.subject_type === "user" ? "users" : "account_requests";
    const result = await env.DB.prepare("UPDATE " + table + " SET email_verified=1,updated_at=? WHERE id=? AND lower(email)=lower(?)").bind(now(), token.subject_id, token.email).run();
    if (!result.meta?.changes) return bad("The account associated with this link no longer exists.", 404);
    await env.DB.prepare("UPDATE email_auth_tokens SET consumed_at=? WHERE id=?").bind(now(), token.id).run();
    return response({ verified: true, message: "Email verified successfully. You can now continue with AHub." });
  }

  if (method === "POST" && pathname === "/api/auth/password/forgot") {
    const body = await jsonBody(request);
    const email = clean(body?.email).toLowerCase();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) return bad("Enter a valid email address.");
    const user = await env.DB.prepare("SELECT id,email FROM users WHERE email=? AND status='active' LIMIT 1").bind(email).first();
    if (user) {
      await env.DB.prepare("UPDATE email_auth_tokens SET consumed_at=? WHERE subject_type='password_reset' AND subject_id=? AND consumed_at IS NULL").bind(now(), user.id).run();
      await issueEmailToken(env, { type: "password_reset", subjectId: user.id, email, subject: "Reset your AHub password", intro: "We received a request to reset your AHub password.", path: "/reset-password", ttlMs: 30 * 60000 });
    }
    return response({ message: "If an eligible AHub account exists for that email, a password-reset link has been sent." });
  }

  if (method === "POST" && pathname === "/api/auth/password/reset") {
    const body = await jsonBody(request);
    const raw = clean(body?.token);
    const password = typeof body?.password === "string" ? body.password : "";
    if (!raw || raw.length > 256 || password.length < 8) return bad("A valid reset token and password of at least 8 characters are required.");
    const token = await env.DB.prepare("SELECT * FROM email_auth_tokens WHERE token_hash=? AND subject_type='password_reset' AND consumed_at IS NULL AND expires_at>?").bind(await sha256(raw), now()).first();
    if (!token) return bad("This password-reset link is invalid or expired.", 401);
    const user = await env.DB.prepare("SELECT id,email FROM users WHERE id=? AND email=? AND status='active'").bind(token.subject_id, token.email).first();
    if (!user) return bad("The account associated with this link is unavailable.", 404);
    await env.DB.prepare("UPDATE users SET password_hash=?,token_version=token_version+1,updated_at=? WHERE id=?").bind(await bcrypt.hash(password, 10), now(), user.id).run();
    await env.DB.prepare("UPDATE sessions SET status='revoked',revoked_at=? WHERE user_id=? AND status='active'").bind(now(), user.id).run();
    await env.DB.prepare("UPDATE email_auth_tokens SET consumed_at=? WHERE subject_id=? AND subject_type='password_reset' AND consumed_at IS NULL").bind(now(), user.id).run();
    return response({ message: "Password reset successfully. Sign in with your new password." });
  }

  if (method === "POST" && pathname === "/api/auth/email/resend-verification") {
    const body = await jsonBody(request);
    const email = clean(body?.email).toLowerCase();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) return bad("Enter a valid email address.");
    const user = await env.DB.prepare("SELECT id,email FROM users WHERE email=? AND email_verified=0 LIMIT 1").bind(email).first();
    const requestRow = user ? null : await env.DB.prepare("SELECT id,email FROM account_requests WHERE email=? AND email_verified=0 AND status='pending_approval' ORDER BY created_at DESC LIMIT 1").bind(email).first();
    const target = user || requestRow;
    if (target) await issueEmailToken(env, { type: user ? "user" : "account_request", subjectId: target.id, email, subject: "Verify your AHub email", intro: "Use this link to verify your AHub email address.", path: "/verify-email" });
    return response({ message: "If an unverified AHub registration exists, a new verification link has been sent." });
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

  if (method === "GET" && pathname === "/api/auth/email/status") {
    return response({ configured: !!env.FIREBASE_PROJECT_ID, enabled: true, paused: false, provider: "firebase", transactionalEmailProvider: env.RESEND_API_KEY && env.EMAIL_FROM ? "resend" : "resend_sender_not_configured", mfaEnabled: false });
  }

  const suspendRoute = pathname.match(new RegExp("^/api/auth/users/([^/]+)/suspend$"));
  if (method === "POST" && suspendRoute) {
    const actor = await authenticated(request, env);
    if (!actor) return bad("A valid active session is required.", 401);
    const userId = suspendRoute[1];
    if (!userId) return bad("User ID is required.");
    if (actor.id !== userId && actor.portal !== "nsg") return bad("Only NSG or the user can suspend this account.", 403);
    const result = await env.DB.prepare("UPDATE users SET status='suspended',token_version=token_version+1,updated_at=? WHERE id=?").bind(now(), userId).run();
    if (!result.meta?.changes) return bad("User not found.", 404);
    await env.DB.prepare("UPDATE sessions SET status='revoked',revoked_at=? WHERE user_id=? AND status='active'").bind(now(), userId).run();
    return response({ message: "User account suspended and all active sessions were invalidated.", userId, status: "suspended" });
  }

  if (method === "GET" && pathname === "/api/auth/requests") {
    const actor = await authenticated(request, env);
    if (!actor) return bad("A valid active session is required.", 401);
    const records = actor.portal === "nsg"
      ? await env.DB.prepare("SELECT id,full_name,email,phone,organization,position,province,district,sector,portal,role,region_scope,parent_region_scope,parent_portal,status,approver_name,rejection_reason,created_at,updated_at FROM account_requests ORDER BY created_at ASC").all()
      : await env.DB.prepare("SELECT id,full_name,email,phone,organization,position,province,district,sector,portal,role,region_scope,parent_region_scope,parent_portal,status,approver_name,rejection_reason,created_at,updated_at FROM account_requests WHERE parent_portal=? AND parent_region_scope=? AND status IN ('pending_approval','approved') ORDER BY created_at ASC").bind(actor.portal, actor.region_scope || "").all();
    const requests = (records.results || []).map(item => ({
      ...item,
      canApprove: item.parent_portal === actor.portal && item.status === "pending_approval" && (!item.parent_region_scope || item.parent_region_scope === actor.region_scope),
      canIssueCode: item.parent_portal === actor.portal && item.status === "approved" && (!item.parent_region_scope || item.parent_region_scope === actor.region_scope)
    }));
    return response({ requests });
  }

  if (method === "POST" && pathname === "/api/auth/approve-request") {
    const actor = await authenticated(request, env);
    if (!actor) return bad("A valid active session is required.", 401);
    const body = await jsonBody(request);
    const requestId = clean(body?.requestId);
    if (!requestId || typeof body?.approved !== "boolean") return bad("Request ID and approval decision are required.");
    const item = await env.DB.prepare("SELECT * FROM account_requests WHERE id=?").bind(requestId).first();
    if (!item) return bad("Account request not found.", 404);
    if (actor.portal !== item.parent_portal && actor.portal !== "nsg") return bad("Only the assigned parent authority or NSG can process this request.", 403);
    if (actor.portal !== "nsg" && item.parent_region_scope && actor.region_scope !== item.parent_region_scope) return bad("This request is outside your assigned region.", 403);
    if (Number(item.email_verified || 0) !== 1) return bad("The applicant must verify their email before this request can be approved.", 403);
    if (item.status !== "pending_approval") return bad("This account request has already been processed.", 409);
    if (!body.approved) {
      const reason = clean(body.reason) || "Rejected by parent authority.";
      await env.DB.prepare("UPDATE account_requests SET status='rejected',rejection_reason=?,approver_name=?,approver_user_id=?,updated_at=? WHERE id=? AND status='pending_approval'")
        .bind(reason, actor.full_name, actor.id, now(), requestId).run();
      return response({ message: "Account request rejected.", status: "rejected" });
    }
    const accessCode = "AHUB-" + Array.from(crypto.getRandomValues(new Uint8Array(4))).map(x => x.toString(16).padStart(2,"0")).join("").toUpperCase();
    const accessCodeHash = await bcrypt.hash(accessCode, 10);
    const expiresAt = new Date(Date.now() + 72 * 3600000).toISOString();
    await env.DB.prepare("UPDATE account_requests SET status='approved',access_code_hash=?,access_code_expires_at=?,approver_name=?,approver_user_id=?,updated_at=? WHERE id=? AND status='pending_approval'")
      .bind(accessCodeHash, expiresAt, actor.full_name, actor.id, now(), requestId).run();
    return response({ message: "Request approved. Share the access code securely with the user.", status: "approved", accessCode, expiresAt });
  }

  const codeRoute = pathname.match(/^\/api\/auth\/requests\/([^/]+)\/access-code$/);
  if (method === "POST" && codeRoute) {
    const actor = await authenticated(request, env);
    if (!actor) return bad("A valid active session is required.", 401);
    const item = await env.DB.prepare("SELECT * FROM account_requests WHERE id=?").bind(codeRoute[1]).first();
    if (!item) return bad("Account request not found.", 404);
    if (item.parent_portal !== actor.portal && actor.portal !== "nsg") return bad("Only the assigned parent authority or NSG can issue this code.", 403);
    if (actor.portal !== "nsg" && item.parent_region_scope && item.parent_region_scope !== actor.region_scope) return bad("This request is outside your assigned region.", 403);
    if (item.status !== "approved") return bad("Only approved requests can receive an activation code.", 409);
    const accessCode = "AHUB-" + Array.from(crypto.getRandomValues(new Uint8Array(4))).map(x => x.toString(16).padStart(2,"0")).join("").toUpperCase();
    const expiresAt = new Date(Date.now() + 72 * 3600000).toISOString();
    await env.DB.prepare("UPDATE account_requests SET access_code_hash=?,access_code_expires_at=?,approver_name=?,approver_user_id=?,updated_at=? WHERE id=?")
      .bind(await bcrypt.hash(accessCode, 10), expiresAt, actor.full_name, actor.id, now(), item.id).run();
    return response({ message: "New activation code issued. The previous code is invalid.", accessCode, expiresAt });
  }

  if (method === "POST" && pathname === "/api/auth/activate") {
    const body = await jsonBody(request);
    if (!body) return bad("A valid JSON request body is required.");
    const portal = clean(body.role).toLowerCase();
    const contact = clean(body.email || body.phone);
    const accessCode = clean(body.accessCode);
    const password = typeof body.password === "string" ? body.password : "";
    if (!PORTALS[portal]) return bad("Portal role is required.");
    if (!contact || !accessCode || password.length < 8) return bad("Email/phone, password (at least 8 characters), and access code are required.");
    const item = await env.DB.prepare("SELECT * FROM account_requests WHERE portal=? AND status='approved' AND (email=? OR phone=?) ORDER BY created_at DESC LIMIT 1")
      .bind(portal, contact.includes("@") ? contact.toLowerCase() : contact, contact).first();
    if (!item) return bad("No approved request was found for this user.", 404);
    if (Number(item.email_verified || 0) !== 1) return bad("Verify the registered email address before activating this account.", 403);
    if (!item.access_code_expires_at || new Date(item.access_code_expires_at).getTime() <= Date.now()) return bad("The access code has expired. Ask the parent authority for a new code.", 401);
    if (!item.access_code_hash || !(await bcrypt.compare(accessCode, item.access_code_hash))) return bad("Invalid or expired access code.", 401);
    const passwordHash = await bcrypt.hash(password, 10);
    const existing = await env.DB.prepare("SELECT id FROM users WHERE portal=? AND (email=? OR phone=?) LIMIT 1").bind(portal,item.email,item.phone).first();
    const userId = existing?.id || id(), timestamp = now();
    if (existing) {
      await env.DB.prepare("UPDATE users SET full_name=?,email=?,phone=?,password_hash=?,role=?,status='active',region_scope=?,organization=?,position=?,province=?,district=?,sector=?,mfa_enabled=?,token_version=token_version+1,updated_at=? WHERE id=?")
        .bind(item.full_name,item.email,item.phone,passwordHash,portal,item.region_scope,item.organization,item.position,item.province,item.district,item.sector,PORTALS[portal].mfa ? 1 : 0,timestamp,userId).run();
    } else {
      await env.DB.prepare("INSERT INTO users (id,full_name,email,phone,password_hash,portal,role,status,region_scope,organization,position,province,district,sector,mfa_enabled,token_version,created_at,updated_at) VALUES (?,?,?,?,?,?,?,'active',?,?,?,?,?,?,?,?,?,?)")
        .bind(userId,item.full_name,item.email,item.phone,passwordHash,portal,portal,item.region_scope,item.organization,item.position,item.province,item.district,item.sector,PORTALS[portal].mfa ? 1 : 0,0,timestamp,timestamp).run();
    }
    await env.DB.prepare("UPDATE account_requests SET status='activated',access_code_hash='',updated_at=? WHERE id=? AND status='approved'").bind(timestamp,item.id).run();
    return response({ message: "Account activated. Sign in with your password and verify the email one-time code if required.", portal, user: { id:userId,fullName:item.full_name,email:item.email,portal,status:"active" } });
  }
  return null;
}
