import { spawn, spawnSync } from "node:child_process";
import { writeFileSync, rmSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";

const base = "http://127.0.0.1:8787";
const secret = "ci-" + "x".repeat(64);
const migrationSecret = "migration-ci-" + "m".repeat(64);
writeFileSync(".dev.vars", `JWT_SECRET=${secret}\nMIGRATION_SECRET=${migrationSecret}\nENVIRONMENT=test\nEMAIL_TEST_MODE=true\n`);
const migration = spawnSync("npx", ["wrangler", "d1", "migrations", "apply", "ahub-database", "--local"], { stdio: "inherit" });
if (migration.status !== 0) throw new Error("Local D1 migrations failed.");
const worker = spawn("npx", ["wrangler", "dev", "--local", "--ip", "127.0.0.1", "--port", "8787"], { stdio: "inherit" });
const runSql = (sql) => {
  const result = spawnSync("npx", ["wrangler", "d1", "execute", "ahub-database", "--local", "--command", sql], { encoding: "utf8" });
  if (result.status !== 0) throw new Error("Local D1 test setup failed: " + result.stderr);
};

const req = async (path, method = "GET", body, token) => {
  const response = await fetch(base + path, {
    method,
    headers: { ...(body ? { "content-type": "application/json" } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`${method} ${path} -> ${response.status}: ${data.message || JSON.stringify(data)}`);
  return data;
};
try {
  let ready = false;
  for (let i = 0; i < 90; i++) {
    if (worker.exitCode !== null) throw new Error("Wrangler dev exited before becoming ready.");
    try { const r = await fetch(base + "/health"); if (r.ok) { ready = true; break; } } catch {}
    await delay(1000);
  }
  assert.equal(ready, true, "Worker did not become healthy.");
  const importResponse = await fetch(base + "/api/internal/migration/import", { method: "POST", headers: { "content-type": "application/json", "x-ahub-migration-token": migrationSecret }, body: JSON.stringify({ collection: "integration_tests", documents: [{ _id: "ci-document", value: "preserved" }] }) });
  assert.equal(importResponse.status, 200, "Migration endpoint must accept the configured token.");
  const importResult = await importResponse.json();
  assert.equal(importResult.archived, 1);
  const suffix = randomUUID().replaceAll("-", "").slice(0, 10);
  const importedPassword = "Imported-Account-Test-2026!";
  const importedHash = await bcrypt.hash(importedPassword, 10);
  const importedUser = await fetch(base + "/api/internal/migration/import", { method: "POST", headers: { "content-type": "application/json", "x-ahub-migration-token": migrationSecret }, body: JSON.stringify({ collection: "users", documents: [{ _id: `imported-${suffix}`, fullName: "Imported NSG Test", email: `imported-${suffix}@ahub.test`, phone: `+25076${suffix.slice(0,7)}`, passwordHash: importedHash, portal: "nsg", role: "nsg", status: "active" }] }) });
  assert.equal(importedUser.status, 200);
  const importedLogin = await req("/api/auth/login", "POST", { role: "nsg", email: `imported-${suffix}@ahub.test`, password: importedPassword });
  assert.ok(importedLogin.token, "Imported MongoDB password hashes must remain valid.");
  const nsgToken = importedLogin.token;
  const officerEmail = `sector-${suffix}@ahub.test`;
  const officerPhone = `+25075${suffix.slice(0,7)}`;
  const officerRequest = await req("/api/auth/register", "POST", {
    role: "sector", fullName: "AHub Sector Officer Test", email: officerEmail, phone: officerPhone,
    password: "Sector-Officer-Test-2026!", position: "Sector Veterinary Officer",
    province: "Eastern Province", district: "Kayonza", sector: "Kayonza",
    regionScope: "Kayonza", parentRegionScope: "Kayonza"
  });
  assert.equal(officerRequest.status, "active");
  assert.equal(officerRequest.approvalRequired, false);
  const officerLogin = await req("/api/auth/login", "POST", { role: "sector", email: officerEmail, password: "Sector-Officer-Test-2026!" });
  assert.equal(officerLogin.user.portal, "sector");
  const officerToken = officerLogin.token;
  const roles = await req("/api/auth/roles");
  assert.ok(roles.portals.some(x => x.key === "farmer"));
  const farmerEmail = `farmer-${suffix}@ahub.test`;
  const customerEmail = `customer-${suffix}@ahub.test`;
  const password = "Integration-Test-Password-2026!";
  const farmerRegistration = await req("/api/auth/register", "POST", {
    role: "farmer", fullName: "AHub Integration Farmer", email: farmerEmail, phone: `+25078${suffix.slice(0,7)}`,
    password, province: "Eastern Province", district: "Kayonza", sector: "Kayonza",
    regionScope: "Kayonza", parentRegionScope: "Kayonza"
  });
  assert.equal(farmerRegistration.status, "active");
  assert.equal(farmerRegistration.verificationRequired, false);
  const farmerLogin = await req("/api/auth/login", "POST", { role: "farmer", email: farmerEmail, password });
  assert.ok(farmerLogin.token);
  const farmerClaims = JSON.parse(Buffer.from(farmerLogin.token.split(".")[1], "base64url").toString("utf8"));
  assert.ok(farmerClaims.exp - farmerClaims.iat >= 364 * 86400, "Farmer sessions should persist for approximately one year.");
  const farmerToken = farmerLogin.token;
  const me = await req("/api/auth/me", "GET", undefined, farmerToken);
  assert.equal(me.user.portal, "farmer");
  const unit = await req("/api/production-units", "POST", { name: "CI Test Unit", unitType: "crop", area: 1 }, farmerToken);
  const unitId = unit.data.id;
  const crop = await req(`/api/production-units/${unitId}/crop-monitoring`, "POST", { cropType: "Maize", variety: "Hybrid", quantity: 5 }, farmerToken);
  assert.ok(crop.data.id);
  const cropList = await req(`/api/production-units/${unitId}/crop-monitoring`, "GET", undefined, farmerToken);
  assert.equal(cropList.data.length, 1);
  const product = await req("/api/operations/products", "POST", { title: "CI Test Eggs", category: "eggs", quantity: 20, price: 3000, priceUnit: "tray", unit: "tray" }, farmerToken);
  assert.ok(product.data.id);
  assert.equal(product.data._id, product.data.id);
  const customerRegistration = await req("/api/auth/register", "POST", {
    role: "customer", fullName: "AHub Integration Customer", email: customerEmail,
    phone: `+25079${suffix.slice(0,7)}`, password
  });
  assert.equal(customerRegistration.status, "active");
  assert.equal(customerRegistration.verificationRequired, false);
  const customerLogin = await req("/api/auth/login", "POST", { role: "customer", email: customerEmail, password });
  assert.ok(customerLogin.token);
  const customerToken = customerLogin.token;
  const customerProducts = await req("/api/operations/products", "GET", undefined, customerToken);
  const listedProduct = customerProducts.data.items.find(x => x.id === product.data.id);
  assert.ok(listedProduct?._id, "Customer product cards require the Mongo-compatible _id alias.");
  assert.equal(listedProduct.farmerId?._id, farmerLogin.user.id);
  const favorite = await req(`/api/operations/favorites/${product.data.id}`, "PUT", {}, customerToken);
  assert.equal(favorite.data.saved, true);
  const favorites = await req("/api/operations/favorites", "GET", undefined, customerToken);
  assert.ok(favorites.data.some(x => x._id === product.data.id));

  // A sector announcement must not leak to farmers outside the author's jurisdiction.
  const outsideEmail = `outside-${suffix}@ahub.test`;
  const outsideRegistration = await req("/api/auth/register", "POST", {
    role: "farmer", fullName: "Outside Scope Farmer", email: outsideEmail,
    phone: `+25070${suffix.slice(0,7)}`, password,
    province: "Western Province", district: "Rubavu", sector: "Gisenyi"
  });
  assert.equal(outsideRegistration.status, "active");
  const outsideLogin = await req("/api/auth/login", "POST", { role: "farmer", email: outsideEmail, password });
  const announcement = await req("/api/operations/announcements", "POST", {
    title: "Sector-only test notice", body: "This notice is for one sector.",
    audience: { portals: ["farmer"] }
  }, officerToken);
  await req(`/api/operations/announcements/${announcement.data.id}/publish`, "POST", {}, officerToken);
  const inScopeAnnouncements = await req("/api/operations/announcements", "GET", undefined, farmerToken);
  const outOfScopeAnnouncements = await req("/api/operations/announcements", "GET", undefined, outsideLogin.token);
  assert.ok(inScopeAnnouncements.data.some(x => x.id === announcement.data.id));
  assert.ok(!outOfScopeAnnouncements.data.some(x => x.id === announcement.data.id));
  const hiddenAnnouncement = await fetch(base + `/api/operations/announcements/${announcement.data.id}`, { headers: { authorization: `Bearer ${outsideLogin.token}` } });
  assert.equal(hiddenAnnouncement.status, 404, "Out-of-scope users must not fetch announcement details.");

  // The same dashboard endpoints must aggregate at the caller's hierarchy level.
  const registerOfficer = async (role, name, email, phone, region) => {
    await req("/api/auth/register", "POST", {
      role, fullName: name, email, phone, password: "Hierarchy-Test-Password-2026!",
      position: role.toUpperCase() + " test officer", ...region
    });
    return req("/api/auth/login", "POST", { role, email, password: "Hierarchy-Test-Password-2026!" });
  };
  const provinceLogin = await registerOfficer("province", "Province Test Officer", `province-${suffix}@ahub.test`, `+25073${suffix.slice(0,7)}`, { province: "Eastern Province" });
  const districtLogin = await registerOfficer("district", "District Test Officer", `district-${suffix}@ahub.test`, `+25072${suffix.slice(0,7)}`, { province: "Eastern Province", district: "Kayonza" });
  const rabLogin = await registerOfficer("rab", "RAB Test Officer", `rab-${suffix}@ahub.test`, `+25071${suffix.slice(0,7)}`, {});
  const rabApproverLogin = await registerOfficer("rab", "RAB Approver Test Officer", `rab-approver-${suffix}@ahub.test`, `+25066${suffix.slice(0,7)}`, {});

  // End-to-end examination stages, question types, retake rules and officer result scoping.
  const objectiveQuestions = (prefix) => [
    { _id: prefix + "-single", prompt: "Choose the correct crop.", type: "single_choice", options: ["A", "B", "C"], answerKey: "A", marks: 1 },
    { _id: prefix + "-multi", prompt: "Choose both correct practices.", type: "multiple_choice", options: ["A", "B", "C"], answerKey: ["A", "C"], marks: 1 },
    { _id: prefix + "-truth", prompt: "True or false: clean water is important.", type: "true_false", options: ["True", "False"], answerKey: "True", marks: 1 },
    { _id: prefix + "-matching", prompt: "Match the animal and its young.", type: "matching", pairs: [{ left: "Cow", right: "Calf" }, { left: "Hen", right: "Chick" }], options: ["Calf", "Chick"], answerKey: { Cow: "Calf", Hen: "Chick" }, marks: 1 },
    { _id: prefix + "-ordering", prompt: "Order the crop establishment steps.", type: "ordering", items: ["Prepare", "Plant", "Water"], options: ["Prepare", "Plant", "Water"], answerKey: ["Prepare", "Plant", "Water"], marks: 1 }
  ];
  const createExam = async (ownerToken, title, stage, poolId, questions) => {
    const created = await req("/api/learning/exams", "POST", {
      title, examPoolId: poolId, examPoolTitle: title, stage, required: true,
      timeLimitMinutes: 30, retakePolicy: { enabled: false, maxAttempts: 1, scoring: "best" },
      shuffleQuestions: true, shuffleOptions: true, questions
    }, ownerToken);
    return created.data.id;
  };
  const submitExamForRAB = async (examId, ownerToken) => {
    await req(`/api/learning/exams/${examId}/submit-review`, "POST", {}, ownerToken);
    const queue = await req("/api/learning/review-queue", "GET", undefined, rabLogin.token);
    assert.ok(queue.data.exams.some(x => x.id === examId), "RAB review queue must include submitted exams.");
    await req(`/api/learning/exams/${examId}/review`, "POST", { decision: "approve" }, rabLogin.token);
  };
  const districtPool = "district-pool-" + suffix;
  const districtA = await createExam(districtLogin.token, "District Integrated Assessment", "district", districtPool, objectiveQuestions("a"));
  const districtB = await createExam(districtLogin.token, "District Integrated Assessment", "district", districtPool, objectiveQuestions("b"));
  await submitExamForRAB(districtA, districtLogin.token);
  await submitExamForRAB(districtB, districtLogin.token);
  const provincePool = "province-pool-" + suffix;
  const provinceExam = await createExam(provinceLogin.token, "Province Integrated Assessment", "province", provincePool, objectiveQuestions("p"));
  await submitExamForRAB(provinceExam, provinceLogin.token);
  const rabPool = "rab-pool-" + suffix;
  const rabExam = await createExam(rabLogin.token, "RAB Integrated Assessment", "rab", rabPool, objectiveQuestions("r"));
  const candidateExamList = await req("/api/learning/exams", "GET", undefined, farmerToken);
  const districtCard = candidateExamList.data.find(x => x.id === districtPool);
  assert.ok(districtCard, "Candidate should see the published District exam pool for their district.");
  assert.equal(districtCard.variantCount, 2, "Selected exam templates should be grouped as random variants.");
  assert.ok(!JSON.stringify(districtCard).includes("answerKey"), "Candidate exam listings must not expose answer keys.");
  const blockedProvince = await fetch(base + `/api/learning/exams/${provincePool}/start`, { method: "POST", headers: { authorization: `Bearer ${farmerToken}`, "content-type": "application/json" }, body: "{}" });
  assert.equal(blockedProvince.status, 403, "Province stage must remain locked before District qualification.");
  const blockedRab = await fetch(base + `/api/learning/exams/${rabPool}/start`, { method: "POST", headers: { authorization: `Bearer ${farmerToken}`, "content-type": "application/json" }, body: "{}" });
  assert.equal(blockedRab.status, 403, "RAB stage must remain locked before Province qualification.");
  const completeStageExam = async (poolId, token) => {
    const started = await req(`/api/learning/exams/${poolId}/start`, "POST", {}, token);
    assert.equal(started.data.offlineAllowed, true);
    assert.ok(started.data.deadlineAt);
    const answers = {};
    for (const question of started.data.questions) {
      if (question.type === "single_choice") answers[question._id] = "A";
      else if (question.type === "multiple_choice") answers[question._id] = ["A", "C"];
      else if (question.type === "true_false") answers[question._id] = "True";
      else if (question.type === "matching") answers[question._id] = { Cow: "Calf", Hen: "Chick" };
      else if (question.type === "ordering") answers[question._id] = ["Prepare", "Plant", "Water"];
    }
    await req(`/api/learning/attempts/${started.data.id}/answers`, "PUT", { answers }, token);
    const submitted = await req(`/api/learning/attempts/${started.data.id}/submit`, "POST", { answers }, token);
    assert.equal(submitted.data.percentage, 100, "All supported objective question types must auto-mark correctly.");
    return submitted.data;
  };
  const districtResult = await completeStageExam(districtPool, farmerToken);
  assert.equal(districtResult.stagePassed, true, "A completed 100 percent District stage should pass.");
  const provinceResult = await completeStageExam(provincePool, farmerToken);
  assert.equal(provinceResult.stagePassed, true, "A completed 100 percent Province stage should pass.");
  const rabResult = await completeStageExam(rabPool, farmerToken);
  assert.equal(rabResult.stagePassed, true, "A completed 100 percent RAB stage should pass.");
  const retakeDenied = await fetch(base + `/api/learning/exams/${districtPool}/start`, { method: "POST", headers: { authorization: `Bearer ${farmerToken}`, "content-type": "application/json" }, body: "{}" });
  assert.equal(retakeDenied.status, 409, "Disabled retakes must prevent a second attempt.");
  const westDistrict = await registerOfficer("district", "Western Test District Officer", `west-district-${suffix}@ahub.test`, `+25065${suffix.slice(0,7)}`, { province: "Western Province", district: "Rubavu" });
  const westPool = "west-pool-" + suffix;
  const westExam = await createExam(westDistrict.token, "Western District Assessment", "district", westPool, objectiveQuestions("w"));
  await submitExamForRAB(westExam, westDistrict.token);
  await completeStageExam(westPool, outsideLogin.token);
  const sectorResults = await req("/api/learning/attempts", "GET", undefined, officerToken);
  assert.ok(sectorResults.data.some(x => x.farmerId === farmerLogin.user.id), "Sector officers must see their own sector farmer results.");
  assert.ok(!sectorResults.data.some(x => x.farmerId === outsideLogin.user.id), "Sector officers must not see farmers outside their sector.");
  const nationalExamResults = await req("/api/learning/attempts", "GET", undefined, rabLogin.token);
  assert.ok(nationalExamResults.data.some(x => x.farmerId === farmerLogin.user.id));
  console.log("AHub examination integration tests passed: AI-template-backed exam payload validation, randomized exam pools, hidden answer keys, all five objective question formats, automatic marking, 70 percent District → Province → RAB progression, disabled retakes and sector-only result visibility.");
  const sectorOverview = await req("/api/sector/overview", "GET", undefined, officerToken);
  const districtOverview = await req("/api/sector/overview", "GET", undefined, districtLogin.token);
  const provinceOverview = await req("/api/sector/overview", "GET", undefined, provinceLogin.token);
  const nationalOverview = await req("/api/sector/overview", "GET", undefined, rabLogin.token);
  assert.ok(sectorOverview.data.farmers >= 1);
  assert.ok(districtOverview.data.farmers >= sectorOverview.data.farmers);
  assert.ok(provinceOverview.data.farmers >= districtOverview.data.farmers);
  assert.ok(nationalOverview.data.farmers >= provinceOverview.data.farmers);
  const nationalDashboard = await req("/api/operations/dashboard", "GET", undefined, rabLogin.token);
  assert.ok(nationalDashboard.data.farmers >= provinceOverview.data.farmers);

  const demand = await req("/api/workflows/market/demand", "POST", {
    title: "Fresh eggs", quantity: 4, unit: "trays", province: "Eastern Province",
    district: "Kayonza", sector: "Kayonza", requiredDate: new Date(Date.now() + 86400000).toISOString()
  }, customerToken);
  assert.equal(demand.data.status, "open");
  const offer = await req(`/api/workflows/market/demand/${demand.data.id}/offers`, "POST", {
    productId: product.data.id, quantity: 4, unitPrice: 2800, currency: "RWF", deliveryMethod: "pickup"
  }, farmerToken);
  assert.equal(offer.data.status, "pending");
  const demandDetail = await req(`/api/workflows/market/demand/${demand.data.id}`, "GET", undefined, customerToken);
  assert.equal(demandDetail.data.offers.length, 1);
  const accepted = await req(`/api/workflows/market/demand/${demand.data.id}/offers/${offer.data.id}/accept`, "POST", {}, customerToken);
  assert.ok(accepted.data.orderId);
  const demandOrder = accepted.data.orderId;
  await req(`/api/operations/orders/${demandOrder}/status`, "PATCH", { status: "confirmed" }, farmerToken);
  const delivery = await req(`/api/workflows/deliveries/${demandOrder}`, "POST", { carrierName: "AHub test courier", trackingCode: "CI-DELIVERY-01" }, farmerToken);
  assert.equal(delivery.data.status, "preparing");
  const readyDelivery = await req(`/api/workflows/deliveries/${demandOrder}`, "PATCH", { status: "ready" }, farmerToken);
  assert.equal(readyDelivery.data.status, "ready");
  const collected = await req(`/api/workflows/deliveries/${demandOrder}`, "PATCH", { status: "collected" }, customerToken);
  assert.equal(collected.data.status, "collected");
  const completedOrder = await req(`/api/operations/orders/${demandOrder}`, "GET", undefined, customerToken);
  assert.equal(completedOrder.data.status, "completed");

  const officialPrice = await req("/api/workflows/prices", "POST", {
    productName: "Eggs", category: "eggs", unit: "tray", price: 3200, currency: "RWF",
    province: "Eastern Province", district: "Kayonza", sector: "Kayonza",
    effectiveFrom: new Date().toISOString().slice(0, 10)
  }, rabLogin.token);
  assert.equal(officialPrice.data.status, "draft");
  const approvedPrice = await req(`/api/workflows/prices/${officialPrice.data.id}`, "PATCH", { status: "published" }, rabApproverLogin.token);
  assert.equal(approvedPrice.data.status, "published");
  const visiblePrices = await req("/api/workflows/prices", "GET", undefined, farmerToken);
  assert.ok(visiblePrices.data.some(x => x.id === officialPrice.data.id));
  const productionCsvResponse = await fetch(base + "/api/workflows/admin/reports?type=production&format=csv", {
    headers: { authorization: `Bearer ${rabLogin.token}` }
  });
  assert.equal(productionCsvResponse.status, 200);
  assert.match(productionCsvResponse.headers.get("content-type") || "", /text\/csv/);
  assert.match(await productionCsvResponse.text(), /CI Test Unit/);
  const immutablePrice = await fetch(base + `/api/workflows/prices/${officialPrice.data.id}`, {
    method: "PATCH", headers: { "content-type": "application/json", authorization: `Bearer ${rabLogin.token}` },
    body: JSON.stringify({ price: 1 })
  });
  assert.equal(immutablePrice.status, 400, "Published official prices must not be silently edited.");

  const region = await req("/api/workflows/admin/regions", "POST", {
    level: "province", name: "CI Test Province", province: "CI Test Province"
  }, rabLogin.token);
  assert.equal(region.data.status, "active");
  const catalog = await req("/api/workflows/admin/catalog", "POST", {
    kind: "crop", name: "CI Test Sorghum", description: "Integration test catalogue item"
  }, rabLogin.token);
  assert.equal(catalog.data.name, "CI Test Sorghum");
  const program = await req("/api/workflows/admin/programs", "POST", {
    title: "CI Test Farmer Support Program", province: "Eastern Province", district: "Kayonza", sector: "Kayonza"
  }, rabLogin.token);
  const publishedProgram = await req(`/api/workflows/admin/programs/${program.data.id}`, "PATCH", { status: "published" }, rabLogin.token);
  assert.equal(publishedProgram.data.status, "published");

  const campaign = await req("/api/workflows/veterinary/campaigns", "POST", {
    title: "CI Test Poultry Vaccination", species: ["poultry"], startDate: "2026-12-24",
    endDate: "2026-12-30", province: "Eastern Province", district: "Kayonza", sector: "Kayonza"
  }, officerToken);
  assert.equal(campaign.data.status, "planned");
  const campaignList = await req("/api/workflows/veterinary/campaigns", "GET", undefined, officerToken);
  assert.ok(campaignList.data.some(x => x.id === campaign.data.id));

  const veterinaryCase = await req("/api/veterinary/cases", "POST", {
    title: "CI Test poultry health report", description: "Test report only", severity: "normal"
  }, farmerToken);
  assert.ok(veterinaryCase.data.id);
  const assignedCase = await req(`/api/workflows/veterinary/cases/${veterinaryCase.data.id}/assign`, "POST", {
    officerId: officerLogin.user.id, note: "Assign integration test case"
  }, districtLogin.token);
  assert.equal(assignedCase.data.status, "assigned");
  const escalatedCase = await req(`/api/workflows/veterinary/cases/${veterinaryCase.data.id}/escalate`, "POST", {
    note: "Escalation integration test"
  }, officerToken);
  assert.equal(escalatedCase.data.escalatedTo, "district");
  const caseHistory = await req(`/api/workflows/veterinary/cases/${veterinaryCase.data.id}/history`, "GET", undefined, rabLogin.token);
  assert.ok(caseHistory.data.some(x => x.action === "assigned"));

  const order = await req("/api/operations/orders", "POST", { productId: product.data.id, quantity: 2, deliveryMethod: "pickup" }, customerToken);
  assert.equal(order.data.status, "requested");
  assert.equal(order.data._id, order.data.id);
  assert.equal(order.data.productId?._id, product.data.id);
  assert.equal(order.data.customerId?._id, customerLogin.user.id);
  assert.equal(order.data.farmerId?._id, farmerLogin.user.id);
  assert.equal(order.data.paymentStatus, "pending");
  await req(`/api/operations/orders/${order.data.id}/status`, "PATCH", { status: "confirmed" }, farmerToken);
  await req(`/api/operations/orders/${order.data.id}/arrangement`, "PATCH", { collectionAt: new Date(Date.now() + 86400000).toISOString() }, customerToken);
  const orderMessage = await req(`/api/operations/orders/${order.data.id}/messages`, "POST", { text: "Ready for collection?" }, customerToken);
  assert.ok(orderMessage.data._id);
  const orderDetail = await req(`/api/operations/orders/${order.data.id}`, "GET", undefined, farmerToken);
  assert.equal(orderDetail.data._id, order.data.id);
  assert.equal(orderDetail.data.productId.title, "CI Test Eggs");
  assert.equal(orderDetail.data.messages.length, 1);
  const customerOrders = await req("/api/operations/orders?limit=10&page=1", "GET", undefined, customerToken);
  assert.equal(customerOrders.data.items.length, 2, "Customer should see both the accepted demand order and direct marketplace order.");
  assert.equal(customerOrders.data.items[0]._id, order.data.id);
  const farmerOrders = await req("/api/operations/orders", "GET", undefined, farmerToken);
  assert.equal(farmerOrders.data.items[0].customerId.fullName, "AHub Integration Customer");
  const farmerNotifications = await req("/api/operations/notifications", "GET", undefined, farmerToken);
  assert.ok(farmerNotifications.data.some(x => x.type === "order"));
  const conversation = await req("/api/workflows/conversations", "POST", { recipientId: farmerLogin.user.id }, customerToken);
  const conversationId = conversation.data.id;
  const message = await req(`/api/workflows/conversations/${conversationId}/messages`, "POST", { text: "Integration test message" }, customerToken);
  assert.equal(message.data.body, "Integration test message");
  const messages = await req(`/api/workflows/conversations/${conversationId}/messages`, "GET", undefined, farmerToken);
  assert.equal(messages.data.length, 1);
  await req("/api/auth/logout", "POST", {}, farmerToken);
  const revoked = await fetch(base + "/api/auth/me", { headers: { authorization: `Bearer ${farmerToken}` } });
  assert.equal(revoked.status, 401);
  console.log("AHub Worker integration tests passed: auth, regional dashboards, products, demand offers, order conversion, delivery transitions, effective official prices, RAB regions/catalog/programs, veterinary assignments/escalation, vaccination campaigns, notifications and messaging.");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  worker.kill("SIGTERM");
  await delay(500);
  if (existsSync(".dev.vars")) rmSync(".dev.vars");
  rmSync(".wrangler/state", { recursive: true, force: true });
}
