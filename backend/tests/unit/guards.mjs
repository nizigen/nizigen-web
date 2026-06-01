import test from "node:test";
import assert from "node:assert/strict";
import { Reflector } from "@nestjs/core";
import authPkg from "../../dist/common/guards/auth.guard.js";
import ownerPkg from "../../dist/common/guards/owner-scope.guard.js";

const { AuthGuard, isDevAuthHeaderAllowedForTest, normalizeUserIdForTest } = authPkg;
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

test("AuthGuard disables dev x-user-id in production unless explicitly allowed", () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalAllow = process.env.ALLOW_DEV_AUTH_HEADER;
  const guard = new AuthGuard(new Reflector());
  try {
    process.env.NODE_ENV = "production";
    delete process.env.ALLOW_DEV_AUTH_HEADER;
    assert.equal(isDevAuthHeaderAllowedForTest(), false);
    assert.throws(() => guard.canActivate(mockContext({ headers: { "x-user-id": "alice" } })), /DEV_AUTH_HEADER_DISABLED/);

    process.env.ALLOW_DEV_AUTH_HEADER = "true";
    const req = { headers: { "x-user-id": "alice" } };
    assert.equal(guard.canActivate(mockContext(req)), true);
    assert.equal(req.currentUser.userId, normalizeUserIdForTest("alice"));
  } finally {
    if (originalNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalNodeEnv;
    }
    if (originalAllow === undefined) {
      delete process.env.ALLOW_DEV_AUTH_HEADER;
    } else {
      process.env.ALLOW_DEV_AUTH_HEADER = originalAllow;
    }
  }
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
