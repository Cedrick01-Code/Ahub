import { handleAuth, authenticated } from "./auth.js";
import { handleData, generateAHubAssistantResponse } from "./data.js";

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  "access-control-allow-headers": "authorization,content-type,idempotency-key",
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
  if (!env.DB) return { connected: false, schemaReady: false, reason: "d1_binding_missing" };
  try {
    const row = await env.DB.prepare("SELECT 1 AS ok").first();
    if (Number(row?.ok) !== 1) return { connected: false, schemaReady: false, reason: "d1_query_unexpected_result" };
    const requiredTables = [
      "users", "sessions", "production_units", "crops", "livestock", "products",
      "orders", "order_items", "veterinary_cases", "vet_visit_requests",
      "notifications", "announcements", "announcement_receipts", "audit_logs",
      "conversations", "conversation_members", "messages", "learning_courses",
      "learning_assignments", "learning_exams", "learning_submissions",
      "learning_attempts", "incidents", "security_policies", "push_subscriptions",
      "demand_requests", "demand_offers", "delivery_records", "official_prices", "app_records", "app_events", "assistant_turns"
    ];
    const placeholders = requiredTables.map(() => "?").join(",");
    const result = await env.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name IN (" + placeholders + ")"
    ).bind(...requiredTables).all();
    const found = new Set((result.results || []).map(item => item.name));
    const missingTables = requiredTables.filter(name => !found.has(name));
    return {
      connected: true,
      schemaReady: missingTables.length === 0,
      missingTables,
      database: "ahub-database",
      engine: "cloudflare-d1"
    };
  } catch (error) {
    return { connected: false, schemaReady: false, reason: "d1_query_failed", detail: String(error?.message || "unknown_error").slice(0, 160) };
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
        migrationStage: !databaseCheck.connected ? "cloudflare_d1_connection_failed" : databaseCheck.schemaReady ? "d1_core_schema_ready" : "d1_schema_incomplete",
        apiReady: databaseCheck.connected && databaseCheck.schemaReady && !!env.JWT_SECRET,
        apiCoverage: "partial_feature_parity_requires_portal_workflow_tests",
        migratedApiGroups: ["authentication", "farmer-production-units-crops-livestock", "marketplace-orders-favorites", "veterinary-governance", "learning-courses-assignments-exams", "nsg-administration", "messaging-notifications-announcements", "sector-monitoring", "assistant-chat", "weather"],
        integrations: {
          workersAI: !!env.AI,
          weather: { openMeteoForecast: true, weatherApiAgriculture: !!env.WEATHERAPI_KEY, weatherApiHistory: !!env.WEATHERAPI_KEY },
          emailMfa: false,
          emailVerification: !!env.FIREBASE_PROJECT_ID,
          resendTransactionalEmail: env.EMAILS_ENABLED === "true" && !!(env.RESEND_API_KEY && env.EMAIL_FROM),
          translation: !!env.GOOGLE_TRANSLATE_API_KEY,
          mediaStorage: "inline-d1-limited-size"
        },
        database: databaseCheck.connected ? "connected" : "disconnected",
        databaseCheck,
        firebase: { hosting: "frontend", authentication: env.FIREBASE_PROJECT_ID ? "id_token_verified_by_worker" : "project_id_missing", projectId: env.FIREBASE_PROJECT_ID || null },
        timestamp: new Date().toISOString()
      }, databaseCheck.connected && databaseCheck.schemaReady ? 200 : 503);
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
          } else if (collection === "accountrequests" && doc.fullName && doc.email && doc.phone && doc.portal) {
            await env.DB.prepare("INSERT OR REPLACE INTO account_requests(id,full_name,email,phone,organization,position,province,district,sector,portal,role,region_scope,parent_region_scope,parent_portal,status,password_hash,access_code_hash,access_code_expires_at,approver_user_id,approver_name,rejection_reason,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
              .bind(id,String(doc.fullName),String(doc.email).toLowerCase(),String(doc.phone),String(doc.organization||""),String(doc.position||""),String(doc.province||""),String(doc.district||""),String(doc.sector||""),String(doc.portal),String(doc.role||doc.portal),String(doc.regionScope||""),String(doc.parentRegionScope||""),doc.parentPortal||null,String(doc.status||"pending_approval"),String(doc.passwordHash||""),String(doc.accessCodeHash||""),doc.accessCodeExpiresAt?new Date(doc.accessCodeExpiresAt).toISOString():null,doc.approverUserId?String(doc.approverUserId):null,String(doc.approverName||""),String(doc.rejectionReason||""),created,updated).run().catch(()=>{});
            mapped++;
          } else if (collection === "assistantturns" && doc.userId && doc.role && doc.content) {
            await env.DB.prepare("INSERT OR REPLACE INTO assistant_turns(id,user_id,role,content,conversation_id,created_at) VALUES(?,?,?,?,?,?)")
              .bind(id,String(doc.userId),String(doc.role),String(doc.content),doc.conversationId?String(doc.conversationId):null,created).run().catch(()=>{});
            mapped++;
          } else if (collection === "orders" && doc.customerId && doc.farmerId && doc.productId) {
            const delivery={deliveryAddress:doc.deliveryAddress||{},deliveryMethod:doc.deliveryMethod||"pickup",deliveryFee:Number(doc.deliveryFee||0),paymentMethod:doc.paymentMethod||"cash_on_delivery",paymentStatus:doc.paymentStatus||"pending",paymentReference:doc.paymentReference||"",rejectionReason:doc.rejectionReason||"",cancellationReason:doc.cancellationReason||"",collectionAt:doc.collectionAt||null,deliveredAt:doc.deliveredAt||null,completedAt:doc.completedAt||null,events:doc.events||[],messages:doc.messages||[]};
            await env.DB.prepare("INSERT INTO orders(id,customer_id,farmer_id,status,total_amount,currency,delivery_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status,total_amount=excluded.total_amount,delivery_json=excluded.delivery_json,updated_at=excluded.updated_at")
              .bind(id,String(doc.customerId),String(doc.farmerId),String(doc.status||"requested"),Number(doc.totalAmount||0),String(doc.currency||"RWF"),JSON.stringify(delivery),created,updated).run().catch(()=>{});
            await env.DB.prepare("INSERT OR REPLACE INTO order_items(id,order_id,product_id,title_snapshot,quantity,unit_price,line_total) VALUES(?,?,?,?,?,?,?)")
              .bind(id+"-item",id,String(doc.productId),String(doc.productTitle||doc.title||"Product"),Number(doc.quantity||1),Number(doc.unitPrice||0),Number(doc.totalAmount||0)).run().catch(()=>{});
            if (doc.paymentStatus) await env.DB.prepare("INSERT OR REPLACE INTO payments(id,order_id,provider,provider_reference,amount,currency,status,metadata_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)")
              .bind(id+"-payment",id,String(doc.paymentMethod||"manual"),String(doc.paymentReference||""),Number(doc.totalAmount||0),String(doc.currency||"RWF"),String(doc.paymentStatus),JSON.stringify({source:"MongoDB migration"}),created,updated).run().catch(()=>{});
            for (const [index,event] of (doc.messages||[]).entries()) await env.DB.prepare("INSERT OR IGNORE INTO app_events(id,domain,record_id,actor_id,action,data_json,created_at) VALUES(?,'order_messages',?,?, 'message',?,?)")
              .bind(id+"-message-"+index,id,String(event.senderId||doc.customerId),JSON.stringify(event),event.createdAt?new Date(event.createdAt).toISOString():created).run().catch(()=>{});
            mapped++;
          } else if ((collection === "conversations" || collection === "workflowconversations") && Array.isArray(doc.participants)) {
            await env.DB.prepare("INSERT OR REPLACE INTO conversations(id,kind,metadata_json,created_at,updated_at) VALUES(?,?,?,?,?)").bind(id,"direct",JSON.stringify(doc),created,updated).run().catch(()=>{});
            for (const member of doc.participants) await env.DB.prepare("INSERT OR IGNORE INTO conversation_members(conversation_id,user_id) VALUES(?,?)").bind(id,String(member)).run().catch(()=>{});
            mapped++;
          } else if ((collection === "messages" || collection === "conversationmessages") && doc.conversationId && doc.senderId) {
            await env.DB.prepare("INSERT OR REPLACE INTO messages(id,conversation_id,sender_id,body,attachments_json,read_at,created_at) VALUES(?,?,?,?,?,?,?)").bind(id,String(doc.conversationId),String(doc.senderId),String(doc.body||doc.text||""),JSON.stringify(doc.attachments||[]),doc.readAt?new Date(doc.readAt).toISOString():null,created).run().catch(()=>{});
            mapped++;
          } else if (collection === "workflowveterinarycases" && doc.farmerId) {
            const loc=doc.location||{};
            await env.DB.prepare("INSERT OR REPLACE INTO veterinary_cases(id,farmer_id,production_unit_id,assigned_officer_id,province,district,sector,status,severity,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)")
              .bind(id,String(doc.farmerId),doc.productionUnitId?String(doc.productionUnitId):null,doc.assignedOfficerId?String(doc.assignedOfficerId):null,String(loc.province||""),String(loc.district||""),String(loc.sector||""),String(doc.status||"open"),String(doc.urgency||"normal"),JSON.stringify(doc),created,updated).run().catch(()=>{});
            mapped++;
          } else if (collection === "vetvisitrequests" && doc.farmerId) {
            await env.DB.prepare("INSERT OR REPLACE INTO vet_visit_requests(id,case_id,farmer_id,officer_id,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)").bind(id,doc.caseId?String(doc.caseId):null,String(doc.farmerId),doc.officerId?String(doc.officerId):null,String(doc.status||"pending"),JSON.stringify(doc),created,updated).run().catch(()=>{});
            mapped++;
          } else if (collection === "demandrequests" && doc.customerId) {
            await env.DB.prepare("INSERT OR REPLACE INTO demand_requests(id,customer_id,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?)").bind(id,String(doc.customerId),String(doc.status||"open"),JSON.stringify(doc),created,updated).run().catch(()=>{});
            mapped++;
          } else if (collection === "courses" && doc.authorId && doc.title) {
            await env.DB.prepare("INSERT OR REPLACE INTO learning_courses(id,owner_id,owner_sector_id,title,code,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(id,String(doc.authorId),String(doc.ownerSectorId||""),String(doc.title),String(doc.code||id),String(doc.status==="in_review"?"pending_review":doc.status||"draft"),JSON.stringify(doc),created,updated).run().catch(()=>{});
            mapped++;
          } else if (collection === "assignments" && doc.authorId) {
            await env.DB.prepare("INSERT OR REPLACE INTO learning_assignments(id,owner_id,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?)").bind(id,String(doc.authorId),String(doc.status||"draft"),JSON.stringify(doc),created,updated).run().catch(()=>{});
            mapped++;
          } else if (collection === "exams" && doc.authorId) {
            await env.DB.prepare("INSERT OR REPLACE INTO learning_exams(id,owner_id,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?)").bind(id,String(doc.authorId),String(doc.status==="in_review"?"pending_review":doc.status||"draft"),JSON.stringify(doc),created,updated).run().catch(()=>{});
            mapped++;
          } else if (collection === "submissions" && doc.farmerId) {
            await env.DB.prepare("INSERT OR REPLACE INTO learning_submissions(id,user_id,assignment_id,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?)").bind(id,String(doc.farmerId),doc.assignmentId?String(doc.assignmentId):null,String(doc.status||"submitted"),JSON.stringify(doc),created,updated).run().catch(()=>{});
            mapped++;
          } else if (collection === "examattempts" && doc.farmerId) {
            await env.DB.prepare("INSERT OR REPLACE INTO learning_attempts(id,user_id,exam_id,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?)").bind(id,String(doc.farmerId),String(doc.examId||""),String(doc.status||"in_progress"),JSON.stringify(doc),created,updated).run().catch(()=>{});
            mapped++;
          } else if (collection === "announcements" && doc.title && doc.body) {
            await env.DB.prepare("INSERT OR REPLACE INTO announcements(id,author_id,title,body,audience_json,status,published_at,created_at) VALUES(?,?,?,?,?,?,?,?)").bind(id,doc.authorId?String(doc.authorId):null,String(doc.title),String(doc.body),JSON.stringify(doc.audience||{}),String(doc.status||"published"),doc.publishedAt?new Date(doc.publishedAt).toISOString():null,created).run().catch(()=>{});
            mapped++;
          } else if (collection === "notifications" && (doc.userId || doc.farmerId)) {
            await env.DB.prepare("INSERT OR REPLACE INTO notifications(id,user_id,type,payload_json,read_at,created_at) VALUES(?,?,?,?,?,?)").bind(id,String(doc.userId||doc.farmerId),String(doc.type||"general"),JSON.stringify(doc),doc.readAt?new Date(doc.readAt).toISOString():null,created).run().catch(()=>{});
            mapped++;
          } else if (collection === "learningnotifications" && (doc.farmerId || doc.userId)) {
            await env.DB.prepare("INSERT OR REPLACE INTO learning_notifications(id,user_id,data_json,read_at,created_at) VALUES(?,?,?,?,?)").bind(id,String(doc.farmerId||doc.userId),JSON.stringify(doc),doc.readAt?new Date(doc.readAt).toISOString():null,created).run().catch(()=>{});
            mapped++;
          } else if (collection === "securityincidents" && doc.title) {
            await env.DB.prepare("INSERT OR REPLACE INTO incidents(id,reporter_id,status,severity,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?)").bind(id,doc.createdBy?String(doc.createdBy):null,String(doc.status||"open"),String(doc.severity||"medium"),JSON.stringify(doc),created,updated).run().catch(()=>{});
            mapped++;
          } else if (collection === "fieldtasks" && doc.farmerId) {
            await env.DB.prepare("INSERT OR REPLACE INTO field_tasks(id,farmer_id,sector_id,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?)").bind(id,String(doc.farmerId),String(doc.sectorId||""),String(doc.status||"assigned"),JSON.stringify(doc),created,updated).run().catch(()=>{});
            mapped++;
          } else if (["plotactivities","cropmonitoringrecords","livestockhealthrecords","animalproductionrecords","harvestrecords"].includes(collection) && (doc.plotId || doc.productionUnitId) && doc.farmerId) {
            const kind=collection.replace(/records$/,"").replace(/activities$/,"activity");
            await env.DB.prepare("INSERT OR REPLACE INTO plot_activities(id,plot_id,farmer_id,data_json,occurred_at,created_at) VALUES(?,?,?,?,?,?)").bind(id,String(doc.plotId||doc.productionUnitId),String(doc.farmerId),JSON.stringify({...doc,kind}),doc.occurredAt?new Date(doc.occurredAt).toISOString():created,created).run().catch(()=>{});
            mapped++;
          } else if (collection === "livestockpopulationrecords" && (doc.productionUnitId || doc.plotId) && doc.farmerId && doc.species) {
            await env.DB.prepare("INSERT OR REPLACE INTO livestock(id,production_unit_id,species,breed,quantity,health_status,acquired_at,metadata_json) VALUES(?,?,?,?,?,?,?,?)").bind(id,String(doc.productionUnitId||doc.plotId),String(doc.species),String(doc.breed||""),Number(doc.quantity||1),String(doc.healthStatus||"unknown"),doc.acquiredAt?new Date(doc.acquiredAt).toISOString():created,JSON.stringify(doc)).run().catch(()=>{});
            mapped++;
          } else if ((collection === "learningaudits" || collection === "auditevents") && doc.action) {
            await env.DB.prepare("INSERT OR REPLACE INTO audit_logs(id,actor_id,action,resource_type,resource_id,details_json,ip_address,created_at) VALUES(?,?,?,?,?,?,?,?)").bind(id,doc.actorId?String(doc.actorId):null,String(doc.action),String(doc.resourceType||collection),doc.resourceId?String(doc.resourceId):null,JSON.stringify(doc.details||doc),String(doc.ipAddress||""),created).run().catch(()=>{});
            mapped++;
          } else if (collection === "securitypolicies" && doc.key) {
            await env.DB.prepare("INSERT OR REPLACE INTO security_policies(key,value_json,updated_by,updated_at) VALUES(?,?,?,?)").bind(String(doc.key),JSON.stringify(doc.settings||doc),doc.updatedBy?String(doc.updatedBy):null,updated).run().catch(()=>{});
            mapped++;
          } else if (collection === "workflowauditevents" || collection === "securityevents") {
            await env.DB.prepare("INSERT OR REPLACE INTO audit_logs(id,actor_id,action,resource_type,resource_id,details_json,ip_address,created_at) VALUES(?,?,?,?,?,?,?,?)").bind(id,doc.actorId?String(doc.actorId):null,String(doc.action||doc.eventType||"legacy_event"),String(doc.targetType||doc.eventType||collection),doc.targetId?String(doc.targetId):null,JSON.stringify(doc.metadata||doc),String(doc.ipAddress||""),created).run().catch(()=>{});
            mapped++;
          } else if (collection === "productionunits" && doc.farmerId && doc.name) {
            const category=String(doc.category||"plants"),plant=doc.plantData||{},animals=doc.livestockData||{};
            await env.DB.prepare("INSERT INTO production_units(id,farmer_id,name,unit_type,area,area_unit,location_json,status,metadata_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,unit_type=excluded.unit_type,area=excluded.area,area_unit=excluded.area_unit,location_json=excluded.location_json,status=excluded.status,metadata_json=excluded.metadata_json,updated_at=excluded.updated_at")
              .bind(id,String(doc.farmerId),String(doc.name),category,Number(plant.landSize)||null,String(plant.landUnit||""),JSON.stringify(doc.location||{}),String(doc.status||"active"),JSON.stringify(doc),created,updated).run().catch(()=>{});
            if (category==="plants" && plant.cropName) await env.DB.prepare("INSERT OR REPLACE INTO crops(id,production_unit_id,crop_type,variety,planted_at,expected_harvest_at,quantity,unit,status,metadata_json) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(id+"-crop",id,String(plant.cropName),String(plant.cropVariety||""),plant.plantingDate?new Date(plant.plantingDate).toISOString():null,plant.expectedHarvestDate?new Date(plant.expectedHarvestDate).toISOString():null,Number(plant.seedQuantity)||null,String(plant.seedUnit||""),String(plant.currentGrowthStage||"planted"),JSON.stringify(plant)).run().catch(()=>{});
            if (category==="animals" && animals.animalType) await env.DB.prepare("INSERT OR REPLACE INTO livestock(id,production_unit_id,species,breed,quantity,health_status,acquired_at,metadata_json) VALUES(?,?,?,?,?,?,?,?)").bind(id+"-livestock",id,String(animals.animalType),String(animals.breed||""),Number(animals.population?.total||1),String(animals.health?.generalStatus||"unknown"),animals.production?.acquisitionDate?new Date(animals.production.acquisitionDate).toISOString():null,JSON.stringify(animals)).run().catch(()=>{});
            mapped++;
          } else {
            const aliases = { issues:"issues", plots:"plots", problems:"problems", visits:"visits", vetvisits:"vet_visits", securityalerts:"security_alerts", securitybackuprecords:"security_backups", officialprices:"official_prices", practicereports:"practice_reports" };
            const domain = aliases[collection] || collection;
            const supported = new Set(["issues","plots","problems","visits","vet_visits","security_alerts","security_backups","official_prices","practice_reports"]);
            if (supported.has(domain)) {
              const ownerRow = owner ? await env.DB.prepare("SELECT id FROM users WHERE id=?").bind(owner).first() : null;
              const location = doc.location || doc.region || {};
              await env.DB.prepare("INSERT INTO app_records(id,domain,owner_id,province,district,sector,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET domain=excluded.domain,owner_id=excluded.owner_id,province=excluded.province,district=excluded.district,sector=excluded.sector,status=excluded.status,data_json=excluded.data_json,updated_at=excluded.updated_at")
                .bind(id,domain,ownerRow?.id||null,String(location.province||doc.province||""),String(location.district||doc.district||""),String(location.sector||doc.sector||""),String(doc.status||"active"),JSON.stringify(doc),created,updated).run().catch(()=>{});
              mapped++;
            }
          }
        }
        return json({ collection, received: documents.length, archived, mapped });
      }
      if (request.method === "POST" && url.pathname === "/api/operations/assistant/public") {
        const body = await request.json().catch(() => ({}));
        const prompt = String(body.message || body.prompt || body.question || "").trim();
        if (!prompt) return json({ message: "Message is required." }, 400);
        if (prompt.length > 4000) return json({ message: "Message is too long." }, 413);
        const generated = await generateAHubAssistantResponse(env, [{ role: "user", content: prompt }]);
        return json({ message: generated.text, reply: generated.text, provider: generated.provider });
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
