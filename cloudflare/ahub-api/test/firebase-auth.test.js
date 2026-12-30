import test from "node:test";
import assert from "node:assert/strict";
import { isFirebaseEmailVerified } from "../src/auth.js";

test("accepts a Firebase identity only when its emailVerified claim is true", () => {
  assert.equal(isFirebaseEmailVerified({ emailVerified: true }), true);
  assert.equal(isFirebaseEmailVerified({ emailVerified: false }), false);
  assert.equal(isFirebaseEmailVerified({}), false);
  assert.equal(isFirebaseEmailVerified(null), false);
});
