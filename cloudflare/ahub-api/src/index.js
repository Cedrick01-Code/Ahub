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
      if (request.method === "POST" && url.pathname === "/api/internal/migration/import") {
        const expected = env.MIGRATION_SECRET;
        const supplied = request.headers.get("x-ahub-migration-token") || "";
        if (!expected || supplied.length !== expected.length || !crypto.subtle) return json({ message: "Migration endpoint is not configured." }, 503);
        const a = new TextEncoder().encode(supplied), b = new TextEncoder().encode(expected);
        const digestA = await crypto.subtle.digest("SHA-256", a), digestB = await crypto.subtle.digest("SHA-256", b);
        const da = new Uint8Array(digestA), db = new Uint8Array(digestB);
        let mismatch = 0; for (let i = 0; i < da.length; i++) mismatch |= da[i] ^ db[i];
        if (mismatch !== 0) return json({ message: "Unauthorized." }, 401);
        const body = await request.json().catch(() => null);
        const collection = String(body?.collection || "").toLowerCase();
        const documents = Array.isArray(body?.documents) ? body.documents : [];
        if (!/^[a-z0-9_]+$/.test(collection) || documents.length > 50) return json({ message: "Invalid migration batch." }, 400);
        let archived = 0, mapped = 0;
        for (const doc of documents) {
          if (!doc || typeof doc !== "object") continue;
          const id = String(doc._id || doc.id || "");
          if (!id) continue;
          const owner = String(doc.farmerId || doc.customerId || doc.ownerId || doc.userId || "");
          const created = doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString();
          const updated = doc.updatedAt ? new Date(doc.updatedAt).toISOString() : created;
          await env.DB.prepare("INSERT INTO legacy_documents(collection_name,document_id,owner_id,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(collection_name,document_id) DO UPDATE SET owner_id=excluded.owner_id,data_json=excluded.data_json,updated_at=excluded.updated_at")
            .bind(collection, id, owner || null, JSON.stringify(doc), created, updated).run();
          archived++;
          if (collection === "users" && doc.email && doc.phone && doc.passwordHash && doc.portal) {
            await env.DB.prepare("INSERT INTO users(id,full_name,email,phone,password_hash,portal,role,status,region_scope,organization,position,province,district,sector,customer_type,mfa_enabled,token_version,last_login_at,failed_login_attempts,locked_until,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET full_name=excluded.full_name,email=excluded.email,phone=excluded.phone,password_hash=excluded.password_hash,portal=excluded.portal,role=excluded.role,status=excluded.status,region_scope=excluded.region_scope,organization=excluded.organization,position=excluded.position,province=excluded.province,district=excluded.district,sector=excluded.sector,customer_type=excluded.customer_type,mfa_enabled=excluded.mfa_enabled,token_version=excluded.token_version,updated_at=excluded.updated_at")
              .bind(id,String(doc.fullName||""),String(doc.email).toLowerCase(),String(doc.phone),String(doc.passwordHash),String(doc.portal),String(doc.role||doc.portal),String(doc.status||"pending_approval"),String(doc.regionScope||""),String(doc.organization||""),String(doc.position||""),String(doc.province||""),String(doc.district||""),String(doc.sector||""),String(doc.customerType||""),0,Number(doc.tokenVersion||0),doc.lastLoginAt?new Date(doc.lastLoginAt).toISOString():null,Number(doc.failedLoginAttempts||0),doc.lockedUntil?new Date(doc.lockedUntil).toISOString():null,created,updated).run();
            mapped++;
          } else if (collection === "products" && doc.farmerId && doc.title) {
            await env.DB.prepare("INSERT INTO products(id,farmer_id,title,description,category,price,currency,quantity,unit,status,image_key,metadata_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,description=excluded.description,category=excluded.category,price=excluded.price,quantity=excluded.quantity,unit=excluded.unit,status=excluded.status,metadata_json=excluded.metadata_json,updated_at=excluded.updated_at")
              .bind(id,String(doc.farmerId),String(doc.title),String(doc.description||""),String(doc.category||"other"),Number(doc.price||0),String(doc.currency||"RWF"),Number(doc.quantity||0),String(doc.unit||doc.priceUnit||"unit"),String(doc.status||"available"),doc.primaryImage?.publicId||null,JSON.stringify(doc),created,updated).run().catch(()=>{});
            mapped++;
          } else if (collection === "productionunits" && doc.farmerId && doc.name) {
            const category=String(doc.category||"plants"),plant=doc.plantData||{},animals=doc.livestockData||{};
            await env.DB.prepare("INSERT INTO production_units(id,farmer_id,name,unit_type,area,area_unit,location_json,status,metadata_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,unit_type=excluded.unit_type,area=excluded.area,area_unit=excluded.area_unit,location_json=excluded.location_json,status=excluded.status,metadata_json=excluded.metadata_json,updated_at=excluded.updated_at")
              .bind(id,String(doc.farmerId),String(doc.name),category,Number(plant.landSize)||null,String(plant.landUnit||""),JSON.stringify(doc.location||{}),String(doc.status||"active"),JSON.stringify(doc),created,updated).run().catch(()=>{});
            if (category==="plants" && plant.cropName) await env.DB.prepare("INSERT OR REPLACE INTO crops(id,production_unit_id,crop_type,variety,planted_at,expected_harvest_at,quantity,unit,status,metadata_json) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(id+"-crop",id,String(plant.cropName),String(plant.cropVariety||""),plant.plantingDate?new Date(plant.plantingDate).toISOString():null,plant.expectedHarvestDate?new Date(plant.expectedHarvestDate).toISOString():null,Number(plant.seedQuantity)||null,String(plant.seedUnit||""),String(plant.currentGrowthStage||"planted"),JSON.stringify(plant)).run().catch(()=>{});
            if (category==="animals" && animals.animalType) await env.DB.prepare("INSERT OR REPLACE INTO livestock(id,production_unit_id,species,breed,quantity,health_status,acquired_at,metadata_json) VALUES(?,?,?,?,?,?,?,?)").bind(id+"-livestock",id,String(animals.animalType),String(animals.breed||""),Number(animals.population?.total||1),String(animals.health?.generalStatus||"unknown"),animals.production?.acquisitionDate?new Date(animals.production.acquisitionDate).toISOString():null,JSON.stringify(animals)).run().catch(()=>{});
            mapped++;
          }
        }
        return json({ collection, received: documents.length, archived, mapped });
      }
      if (request.method === "POST" && url.pathname === "/api/operations/assistant/public") {
        const body = await request.json().catch(() => ({}));
        const prompt = String(body.message || body.prompt || "").trim();
        if (!prompt) return json({ message: "Message is required." }, 400);
        if (prompt.length > 4000) return json({ message: "Message is too long." }, 413);
        if (!env.AI) return json({ message: "AI service is not configured." }, 503);
        const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
          messages: [
            { role: "system", content: "You are AHub, an agricultural education assistant for Rwanda. Give practical and safe farming guidance. Do not invent live weather, official prices or veterinary diagnoses." },
            { role: "user", content: prompt }
          ]
        });
        const answer = result.response || result.result?.response || "I could not generate a response.";
        return json({ message: answer, reply: answer });
      }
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
