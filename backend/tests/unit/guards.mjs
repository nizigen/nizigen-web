import test from "node:test";
import assert from "node:assert/strict";
import { Reflector } from "@nestjs/core";
import authPkg from "../../dist/common/guards/auth.guard.js";
import ownerPkg from "../../dist/common/guards/owner-scope.guard.js";

const { AuthGuard, normalizeUserIdForTest } = authPkg;
const { OwnerScopeGuard } = ownerPkg;

function mockContext(req, handler = () => {}, klass = class {}) {
  return {
    getHandler: () => handler,
    getClass: () => klass,
    switchToHttp: () => ({
      getRequest: () => req
    })
  };
}

test("AuthGuard normalizes x-user-id and writes currentUser", () => {
  const guard = new AuthGuard(new Reflector());
  const req = { headers: { "x-user-id": "alice" } };
  const ok = guard.canActivate(mockContext(req));
  assert.equal(ok, true);
  assert.equal(req.currentUser.userId, normalizeUserIdForTest("alice"));
});

test("OwnerScopeGuard blocks cross-owner body ownerUserId", () => {
  const guard = new OwnerScopeGuard(new Reflector());
  const req = {
    currentUser: { userId: normalizeUserIdForTest("alice") },
    body: { ownerUserId: normalizeUserIdForTest("bob") }
  };
  assert.throws(() => guard.canActivate(mockContext(req)), /FORBIDDEN_OWNER_SCOPE/);
});

test("OwnerScopeGuard injects ownerScope when request is valid", () => {
  const guard = new OwnerScopeGuard(new Reflector());
  const userId = normalizeUserIdForTest("alice");
  const req = { currentUser: { userId } };
  const ok = guard.canActivate(mockContext(req));
  assert.equal(ok, true);
  assert.equal(req.ownerScope.ownerUserId, userId);
});
