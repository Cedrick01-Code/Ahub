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
\nconst req = async (path, method = "GET", body, token) => {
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
  assert.equal(officerRequest.status, "pending_email_verification");\n  runSql(`UPDATE account_requests SET email_verified=1 WHERE id='${officerRequest.requestId}'`);
  const approved = await req("/api/auth/approve-request", "POST", { requestId: officerRequest.requestId, approved: true }, nsgToken);
  assert.equal(approved.status, "approved");
  const activated = await req("/api/auth/activate", "POST", { role: "sector", email: officerEmail, accessCode: approved.accessCode, password: "Sector-Officer-Test-2026!" });
  assert.equal(activated.portal, "sector");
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
  assert.equal(farmerRegistration.status, "pending_email_verification");\n  runSql(`UPDATE users SET email_verified=1 WHERE id='${farmerRegistration.userId}'`);
  const farmerLogin = await req("/api/auth/login", "POST", { role: "farmer", email: farmerEmail, password });
  assert.ok(farmerLogin.token);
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
  const customerRegistration = await req("/api/auth/register", "POST", {
    role: "customer", fullName: "AHub Integration Customer", email: customerEmail,
    phone: `+25079${suffix.slice(0,7)}`, password
  });
  assert.equal(customerRegistration.status, "pending_email_verification");\n  runSql(`UPDATE users SET email_verified=1 WHERE email='${customerEmail}'`);
  const customerLogin = await req("/api/auth/login", "POST", { role: "customer", email: customerEmail, password });
  assert.ok(customerLogin.token);
  const customerToken = customerLogin.token;
  const order = await req("/api/operations/orders", "POST", { productId: product.data.id, quantity: 2, deliveryMethod: "pickup" }, customerToken);
  assert.equal(order.data.status, "requested");
  await req(`/api/operations/orders/${order.data.id}/status`, "PATCH", { status: "confirmed" }, farmerToken);
  await req(`/api/operations/orders/${order.data.id}/arrangement`, "PATCH", { collectionAt: new Date(Date.now() + 86400000).toISOString() }, customerToken);
  const customerOrders = await req("/api/operations/orders", "GET", undefined, customerToken);
  assert.equal(customerOrders.data.items.length, 1);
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
  console.log("AHub Worker integration tests passed: roles, registration, login, session revocation, production units, crops, products, orders, notifications and messaging.");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  worker.kill("SIGTERM");
  await delay(500);
  if (existsSync(".dev.vars")) rmSync(".dev.vars");
  rmSync(".wrangler/state", { recursive: true, force: true });
}
