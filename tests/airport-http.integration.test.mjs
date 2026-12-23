import assert from "node:assert/strict";
import { test } from "node:test";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { randomBytes } from "node:crypto";

async function unusedLocalPort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}

test("actual registration, session authentication and business API", {
  skip: process.env.RUN_AIRPORT_TEST !== "1",
  timeout: 60000,
}, async () => {
  const db = new URL(process.env.DATABASE_URL || "");
  // Refuse to run against any non-fixture database.
  assert.equal(db.protocol, "postgresql:");
  assert.equal(db.hostname, "127.0.0.1");
  assert.equal(db.pathname, "/airport_ci");
  assert.equal(db.username, "airport_ci");

  const port = await unusedLocalPort();
  const child = spawn(process.execPath, ["dist/index.js"], {
    env: { ...process.env, NODE_ENV: "production", HOST: "127.0.0.1",
      PORT: String(port), SESSION_SECRET: randomBytes(32).toString("hex") },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", chunk => { output = (output + chunk.toString()).slice(-12000); });
  child.stderr.on("data", chunk => { output = (output + chunk.toString()).slice(-12000); });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => finish(new Error("Server startup timed out")), 20000);
      const onExit = code => finish(new Error("Server exited before startup: " + code));
      const onOutput = () => {
        if (output.includes("serving on 127.0.0.1:" + port)) finish();
      };
      function finish(error) {
        clearTimeout(timer);
        child.stdout.off("data", onOutput);
        child.off("exit", onExit);
        child.off("error", finish);
        error ? reject(error) : resolve();
      }
      child.stdout.on("data", onOutput);
      child.once("exit", onExit);
      child.once("error", finish);
    });

    const base = "http://127.0.0.1:" + port;
    const request = (path, { method = "GET", body, cookie } = {}) => fetch(base + path, {
      method,
      redirect: "manual",
      headers: { ...(body ? { "content-type": "application/json" } : {}), ...(cookie ? { cookie } : {}) },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });

    for (const route of ["/api/flights", "/api/passengers", "/api/stats/overview"]) {
      assert.equal((await request(route)).status, 401, route);
    }
    assert.equal((await request("/api/flights", { method: "POST", body: {} })).status, 401);
    assert.equal((await request("/api/user")).status, 401);

    const username = "fixture_" + randomBytes(5).toString("hex");
    const password = randomBytes(20).toString("hex");
    const registration = await request("/api/register", { method: "POST", body: { username, password } });
    assert.equal(registration.status, 201);
    const profile = await registration.json();
    assert.equal(profile.username, username);
    assert.equal(typeof profile.id, "number");
    assert.deepEqual(Object.keys(profile).sort(), ["id", "username"]);
    const cookie = registration.headers.get("set-cookie")?.split(";")[0];
    assert.ok(cookie);

    const current = await request("/api/user", { cookie });
    assert.equal(current.status, 200);
    assert.deepEqual(await current.json(), profile);

    const business = await request("/api/flights", { cookie });
    assert.equal(business.status, 200);
    assert.ok(Array.isArray((await business.json()).data));

    const logout = await request("/api/logout", { method: "POST", cookie });
    assert.equal(logout.status, 200);
    assert.equal((await request("/api/flights", { cookie })).status, 401);

    const login = await request("/api/login", { method: "POST", body: { username, password } });
    assert.equal(login.status, 200);
    assert.deepEqual(await login.json(), profile);
    assert.ok(login.headers.get("set-cookie"));
    assert.ok(!output.includes(username), "response body must not be logged");
    assert.ok(!output.includes(password), "password must not be logged");
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const closed = new Promise(resolve => child.once("close", resolve));
      child.kill();
      await closed;
    }
  }
});
