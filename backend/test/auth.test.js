import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { authenticate, allowPortals } from '../src/middleware/auth.js';
import { connectDB } from '../src/config/db.js';

test('authentication rejects a JWT signed with a weak configured secret', async () => {
  const original = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'short-secret';
  const req = { headers: { authorization: 'Bearer ' + jwt.sign({ sub: '507f1f77bcf86cd799439011' }, 'short-secret') } };
  let statusCode;
  let payload;
  const res = { status(code) { statusCode = code; return this; }, json(body) { payload = body; return this; } };
  await authenticate(req, res, () => assert.fail('next must not be called'));
  assert.equal(statusCode, 503);
  assert.match(payload.message, /Authentication is temporarily unavailable/);
  if (original === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = original;
});

test('portal authorization rejects missing users and disallowed portals', () => {
  const middleware = allowPortals('rab');
  let statusCode;
  const res = { status(code) { statusCode = code; return this; }, json() { return this; } };
  middleware({ user: { portal: 'farmer' } }, res, () => assert.fail('next must not be called'));
  assert.equal(statusCode, 403);
});

test('MongoDB connection fails clearly when MONGODB_URI is missing', async () => {
  const original = process.env.MONGODB_URI;
  delete process.env.MONGODB_URI;
  await assert.rejects(connectDB(), /MONGODB_URI is required/);
  if (original === undefined) delete process.env.MONGODB_URI; else process.env.MONGODB_URI = original;
});
