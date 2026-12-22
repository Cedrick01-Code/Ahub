import { handleAuth, authenticated } from "./auth.js";
import { handleData } from "./data.js";

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  "access-control-allow-headers": "authorization,content-type",
  "access-control-max-age": "86400"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...corsHeaders
    }
  });
}

async function checkDatabase(env) {
  if (!env.DB) return { connected: false, reason: "d1_binding_missing" };
  try {
    const row = await env.DB.prepare("SELECT 1 AS ok").first();
    if (Number(row?.ok) !== 1) return { connected: false, reason: "d1_query_unexpected_result" };
    return { connected: true, database: "ahub-database", engine: "cloudflare-d1" };
  } catch (error) {
    return { connected: false, reason: "d1_query_failed", detail: String(error?.message || "unknown_error").slice(0, 160) };
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });

    if (request.method === "GET" && ["/", "/health", "/api/health"].includes(url.pathname)) {
      const databaseCheck = await checkDatabase(env);
      return json({
        service: "ahub-api",
        platform: "cloudflare-workers",
        status: "worker_online",
        migrationStage: databaseCheck.connected ? "authentication_migrated_d1_core_pending" : "cloudflare_d1_connection_failed",
        apiReady: false,
        migratedApiGroups: ["authentication: roles, register, login, login/verify-mfa, me, logout"],
        database: databaseCheck.connected ? "connected" : "disconnected",
        databaseCheck,
        firebase: "not_used",
        timestamp: new Date().toISOString()
      }, databaseCheck.connected ? 200 : 503);
    }

    try {
      if (url.pathname.startsWith("/api/auth/")) {
        const authResponse = await handleAuth(request, env, url.pathname);
        if (authResponse) {
          const headers = new Headers(authResponse.headers);
          for (const [key, value] of Object.entries(corsHeaders)) headers.set(key, value);
          return new Response(authResponse.body, { status: authResponse.status, headers });
        }
      }
      if (url.pathname.startsWith("/api/")) {
        const user = await authenticated(request, env);
        if (!user) return json({ message: "A valid active session is required." }, 401);
        const dataResponse = await handleData(request, env, user, url.pathname);
        if (dataResponse) {
          const headers = new Headers(dataResponse.headers);
          for (const [key, value] of Object.entries(corsHeaders)) headers.set(key, value);
          return new Response(dataResponse.body, { status: dataResponse.status, headers });
        }
      }
    } catch (error) {
      console.error("AHub API request failed:", error);
      return json({ message: "The request could not be completed." }, 500);
    }

    return json({
      message: "This AHub API route has not yet been migrated to Cloudflare D1.",
      path: url.pathname,
      migrationStage: "cloudflare_d1_migration"
    }, 503);
  }
};
