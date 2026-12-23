import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { publicUser, requireAuth } from "../server/api-security.ts";

const auth = readFileSync(new URL("../server/auth.ts", import.meta.url), "utf8");
const routes = readFileSync(new URL("../server/routes.ts", import.meta.url), "utf8");
const index = readFileSync(new URL("../server/index.ts", import.meta.url), "utf8");

test("public user responses whitelist only id and username", () => {
  const user = { id: 42, username: "demo", password: "dummy-hash", sessionToken: "dummy" };
  assert.deepEqual(publicUser(user), { id: 42, username: "demo" });
  assert.equal(user.password, "dummy-hash");
});

test("business API rejects unauthenticated requests and never calls next", () => {
  let status;
  let body;
  const res = { status(code) { status = code; return this; }, json(data) { body = data; } };
  requireAuth({ isAuthenticated: () => false }, res, () => assert.fail("must not continue"));
  assert.equal(status, 401);
  assert.deepEqual(body, { message: "Unauthorized" });
});

test("authenticated requests continue to their handler", () => {
  let calls = 0;
  requireAuth({ isAuthenticated: () => true }, { status() { assert.fail("must not reject"); } }, () => calls++);
  assert.equal(calls, 1);
});

test("business authentication guard is mounted before the first business route and after auth setup", () => {
  const setup = routes.indexOf("setupAuth(app);");
  const guard = routes.indexOf("router.use(requireAuth);");
  const firstRoute = routes.search(/router\.(?:get|post|put|patch|delete)\(/);
  assert.ok(setup >= 0 && guard > setup && firstRoute > guard);
  assert.match(routes, /app\.use\('\/api', router\)/);
});

test("all three authentication responses use the public profile projection", () => {
  assert.match(auth, /res\.status\(201\)\.json\(publicUser\(user\)\)/);
  assert.match(auth, /res\.status\(200\)\.json\(publicUser\(req\.user\)\)/);
  assert.match(auth, /res\.json\(publicUser\(req\.user\)\)/);
  assert.doesNotMatch(auth, /\.json\((?:req\.user|user)\)/);
});

test("request log preserves metadata and never captures response bodies", () => {
  for (const term of ["req.method", "req.path", "res.statusCode"]) assert.ok(index.includes(term));
  assert.doesNotMatch(index, /capturedJsonResponse|res\.json\s*=|JSON\.stringify/);
});
