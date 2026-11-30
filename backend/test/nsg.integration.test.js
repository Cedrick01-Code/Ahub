import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import app from '../src/app.js';
import User from '../src/models/User.js';
import { SecuritySession } from '../src/models/Security.js';

process.env.NODE_ENV = 'test';
const secret = process.env.JWT_SECRET || 'ahub-test-secret-that-is-at-least-32-chars';
let server, baseUrl, nsg, investigator, farmer, nsgToken, farmerToken, investigatorToken, investigatorSessionId;

const createSessionToken = async user => {
  const sessionId = randomUUID();
  await SecuritySession.create({
    sessionId, userId: user._id, portal: user.portal,
    device: 'NSG integration test', expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });
  return jwt.sign({
    sub: String(user._id), portal: user.portal, role: user.role,
    tokenVersion: Number(user.tokenVersion || 0), sid: sessionId,
  }, secret, { expiresIn: '1h' });
};

const api = async (path, { token, method = 'GET', body } = {}) => {
  const response = await fetch(`${baseUrl}/api/nsg${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return { status: response.status, body: await response.json() };
};

before(async () => {
  const uri = new URL(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ahub_test');
  uri.pathname = '/ahub_nsg_test';
  await mongoose.connect(uri.toString(), { serverSelectionTimeoutMS: 8000 });
  await mongoose.connection.dropDatabase();
  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  nsg = await User.create({
    fullName: 'NSG Administrator', email: 'nsg@test.invalid', phone: '+250700000101',
    passwordHash: 'test', portal: 'nsg', role: 'nsg', status: 'active', tokenVersion: 0,
  });
  investigator = await User.create({
    fullName: 'NSG Investigator', email: 'investigator@test.invalid', phone: '+250700000102',
    passwordHash: 'test', portal: 'nsg', role: 'nsg', status: 'active', tokenVersion: 0,
  });
  farmer = await User.create({
    fullName: 'Test Farmer', email: 'nsg-farmer@test.invalid', phone: '+250700000103',
    passwordHash: 'test', portal: 'farmer', role: 'farmer', status: 'active', tokenVersion: 0,
  });
  nsgToken = await createSessionToken(nsg);
  farmerToken = await createSessionToken(farmer);
  investigatorToken = await createSessionToken(investigator);
  investigatorSessionId = jwt.decode(investigatorToken).sid;
});

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('NSG endpoints reject unauthenticated and non-NSG users', async () => {
  assert.equal((await api('/overview')).status, 401);
  assert.equal((await api('/overview', { token: farmerToken })).status, 403);
  assert.equal((await api('/overview', { token: nsgToken })).status, 200);
});

test('NSG can create, assign, and update a security incident', async () => {
  const created = await api('/incidents', {
    token: nsgToken, method: 'POST',
    body: { title: 'Suspicious account access', description: 'Repeated unauthorized access attempts.', category: 'unauthorized_access', severity: 'high' },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.status, 'open');

  const updated = await api(`/incidents/${created.body.data._id}`, {
    token: nsgToken, method: 'PATCH',
    body: { status: 'investigating', assignedTo: String(investigator._id), note: 'Investigation assigned.' },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.status, 'investigating');
  assert.equal(String(updated.body.data.assignedTo), String(investigator._id));
});

test('NSG can record backup history and read infrastructure health', async () => {
  const saved = await api('/backups', {
    token: nsgToken, method: 'POST',
    body: { provider: 'MongoDB Atlas', backupType: 'database', status: 'success', reference: 'atlas-backup://test-run', note: 'CI test backup record' },
  });
  assert.equal(saved.status, 201);
  const health = await api('/system-health', { token: nsgToken });
  assert.equal(health.status, 200);
  assert.equal(health.body.data.backupStatus, 'success');
  assert.ok(Array.isArray(health.body.data.backgroundJobs));
});

test('NSG security policies are initialized and policy changes are auditable', async () => {
  const policies = await api('/policies', { token: nsgToken });
  assert.equal(policies.status, 200);
  assert.ok(policies.body.data.some(policy => policy.key === 'official_mfa'));
  const policy = policies.body.data.find(item => item.key === 'incident_escalation');
  const changed = await api(`/policies/${policy.key}`, { token: nsgToken, method: 'PATCH', body: { enabled: false } });
  assert.equal(changed.status, 200);
  assert.equal(changed.body.data.enabled, false);
});

test('NSG can revoke another officer session and the revoked token stops working', async () => {
  const revoked = await api(`/sessions/${encodeURIComponent(investigatorSessionId)}/revoke`, { token: nsgToken, method: 'POST', body: {} });
  assert.equal(revoked.status, 200);
  assert.equal((await api('/overview', { token: investigatorToken })).status, 401);
});
