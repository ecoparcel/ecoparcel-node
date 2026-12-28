// Replay the shared fixtures through the public methods, offline.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import * as sdk from "@ecoparcel/sdk";

const contract = new URL("../contract/", import.meta.url);
const read = (file) => JSON.parse(readFileSync(new URL(file, contract), "utf8"));
const operations = read("operations.json");
const camel = (name) => name.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
const bytes = (text) => new Uint8Array(Buffer.from(text, "base64"));
const reply = (status, body, headers) => () => new Response(body === undefined ? null : JSON.stringify(body), { status, headers });
const lost = () => { throw new TypeError("fetch failed"); };
const realSetTimeout = globalThis.setTimeout;

function fixtureReply(response) {
  const body = "file" in response ? bytes(response.file) : "body" in response ? JSON.stringify(response.body) : null;
  return () => new Response(body, { status: response.status, headers: response.headers });
}

/** A client that records its requests and gets these answers in turn. */
function makeClient(replies, options = {}) {
  const sent = [];
  const fetch = async (url, init) => {
    sent.push({ url: new URL(url), init });
    const next = replies[sent.length - 1];
    if (!next) assert.fail("unexpected request");
    return next();
  };
  return { client: new sdk.Ecoparcel({ apiKey: "ecp_test_fixture", fetch, ...options }), sent };
}

/** Run without waiting and return the waits the client asked for. */
async function withoutWaiting(run) {
  const waits = [];
  globalThis.setTimeout = (callback, delay) => { waits.push(delay); return realSetTimeout(callback, 0); };
  try {
    await run();
  } finally {
    globalThis.setTimeout = realSetTimeout;
  }
  return waits;
}

/** Call the method a fixture is about, the way a user would. */
function callCase(client, { request, arguments: values, options, operationId }) {
  const args = [...values];
  if (request.body) args.push(request.body);
  const filters = Object.keys(options).length ? [options] : [];
  const settings = [{ idempotencyKey: request.idempotencyKey }];
  // These filters came after release 1.0.0, so they follow the settings.
  const rest = operationId === "list_service_points" ? [settings, filters] : [filters, settings];
  return client[camel(operationId)](...args, ...rest.flat());
}

function assertRequest({ url, init }, expected) {
  assert.deepEqual([init.method, url.origin, url.pathname], [expected.method, "https://www.ecoparcel.eu", expected.path]);
  assert.deepEqual([...url.searchParams].sort(), [...expected.query].sort());
  assert.deepEqual([init.headers.Authorization, init.headers["Idempotency-Key"], init.redirect], ["Bearer ecp_test_fixture", expected.idempotencyKey, "manual"]);
  assert.deepEqual(init.body && JSON.parse(init.body), expected.body);
  assert.equal(init.headers["Content-Type"], expected.body && "application/json");
}

function assertError(error, family, { status, body }) {
  assert.equal(error.constructor, sdk[family]);
  const { code, message, field, errors, requestId, details } = error;
  assert.deepEqual({ code, message, field, errors, request_id: requestId, details }, body.error);
  assert.equal(error.status, status);
  return true;
}

test("shared cases", async (t) => {
  const covered = new Set();
  for (const file of readdirSync(new URL("cases/", contract)).sort()) {
    const fixture = read(`cases/${file}`);
    covered.add(fixture.operationId);
    await t.test(file, async () => {
      const { client, sent } = makeClient(fixture.responses.map(fixtureReply));
      const last = fixture.responses.at(-1);
      await withoutWaiting(async () => {
        if (fixture.error) {
          await assert.rejects(callCase(client, fixture), (error) => assertError(error, fixture.error, last));
        } else {
          assert.deepEqual(await callCase(client, fixture), last.file ? bytes(last.file) : last.body && { ...last.absent, ...last.body });
        }
      });
      assert.equal(sent.length, fixture.attempts);
      for (const request of sent) assertRequest(request, fixture.request);
    });
  }
  assert.deepEqual(covered, new Set(Object.keys(operations)));
});

test("every error code rejects with its family", async () => {
  for (const [code, { status, family }] of Object.entries(read("errors.json"))) {
    const { client } = makeClient([reply(status, { error: { code } })], { retries: 0 });
    await assert.rejects(client.getBalance(), (error) => error.constructor === sdk[family], code);
  }
});

test("a write without a given key gets one and keeps it across retries", async () => {
  const { client, sent } = makeClient([lost, lost, lost]);
  let failure;
  await withoutWaiting(() => client.payOrder("K7M2QX", { expected_total: "12.40" }).catch((error) => { failure = error; }));
  const keys = new Set(sent.map(({ init }) => init.headers["Idempotency-Key"]));
  assert.ok(failure instanceof sdk.TransportError);
  assert.deepEqual([failure.reason, sent.length, keys], ["network", 3, new Set([failure.idempotencyKey])]);
  assert.match(failure.idempotencyKey, /^[0-9a-f-]{36}$/);
});

test("a timeout of a write without a key is not repeated", async () => {
  const hang = (_url, { signal }) => new Promise((_, reject) => {
    const keepAlive = realSetTimeout(() => {}, 5000);
    signal.addEventListener("abort", () => { clearTimeout(keepAlive); reject(signal.reason); });
  });
  let calls = 0;
  const client = new sdk.Ecoparcel({ apiKey: "one", timeoutMs: 5, fetch: (...args) => { calls++; return hang(...args); } });
  await assert.rejects(client.createWebhook({ url: "https://shop.example.com/webhooks", events: ["order.paid"] }), { name: "TransportError", reason: "timeout" });
  assert.equal(calls, 1);
});

test("waits as long as the API asks but never longer than the timeout", async () => {
  const limited = { "RateLimit-Reset": "7" };
  for (const [status, headers, timeoutMs, expected] of [
    [429, limited, 30_000, 7000],
    [503, { "Retry-After": "4" }, 30_000, 4000],
    [502, limited, 30_000, null],
  ]) {
    const { client } = makeClient([reply(status, {}, headers), reply(200, { items: [] })], { timeoutMs });
    const [wait] = await withoutWaiting(() => client.listWebhooks());
    assert.ok(expected === null ? wait < 1000 : wait === expected, `${status} waited ${wait}`);
  }
  const { client, sent } = makeClient([reply(429, {}, limited)], { timeoutMs: 5000 });
  await assert.rejects(client.listWebhooks(), { name: "RateLimitError", retryAfter: 7 });
  assert.equal(sent.length, 1);
});

test("the caller can cancel during a wait", async () => {
  const controller = new AbortController();
  const { client, sent } = makeClient([() => { setImmediate(() => controller.abort()); return new Response(null, { status: 429, headers: { "Retry-After": "9" } }); }]);
  await assert.rejects(client.listWebhooks({ signal: controller.signal }), { name: "TransportError", reason: "cancelled" });
  assert.equal(sent.length, 1);
});

test("answers that are not the contract", async () => {
  for (const [response, name, code] of [
    [() => new Response("<html>"), "InvalidResponse", undefined],
    [() => new Response(null, { status: 302, headers: { Location: "https://other.example.com/" } }), "ApiError", "unexpected_response"],
    [() => new Response("<html>blocked</html>", { status: 403 }), "PermissionDeniedError", "unexpected_response"],
    [reply(403, { error: { code: 1010 } }), "PermissionDeniedError", "unexpected_response"],
  ]) {
    await assert.rejects(makeClient([response]).client.listWebhooks(), (error) => error.name === name && error.code === code);
  }
});

test("request reaches any API path and no other", async () => {
  const { client, sent } = makeClient([reply(503, {}), reply(200, [1]), reply(200, { x: 1 }), reply(503, {})]);
  await withoutWaiting(async () => {
    assert.deepEqual(await client.request("GET", "/api/v2/later", { query: { a: "b c", skip: null } }), [1]);
    assert.deepEqual(await client.request("POST", "/api/v2/later", { body: { x: null }, idempotencyKey: "mine" }), { x: 1 });
    await assert.rejects(client.request("POST", "/api/v2/later"), sdk.ServerError);
  });
  assert.deepEqual(sent.map(({ init }) => init.headers["Idempotency-Key"]), [undefined, undefined, "mine", undefined]);
  for (const path of ["https://other.example.com/api/x", "//other.example.com/api/x", "/other", "/api/../admin", "/api/%2e%2E/admin", "/api/x?a=1", "/api/x\n"]) {
    await assert.rejects(client.request("GET", path), TypeError, path);
  }
  for (const id of ["", ".", "..", undefined]) await assert.rejects(client.getOrder(id), TypeError);
  await assert.rejects(client.payOrder("K7M2QX", {}, { idempotencyKey: "" }), TypeError);
  assert.equal(sent.length, 4);
});

test("an empty success is null through request", async () => {
  assert.equal(await makeClient([reply(204)]).client.request("DELETE", "/api/v2/later"), null);
});

test("configuration", async () => {
  for (const options of [{ apiKey: "" }, { apiKey: "a b" }, { baseUrl: "http://www.ecoparcel.eu" }, { baseUrl: "https://user@example.com" },
    { baseUrl: "https://example.com/api" }, { timeoutMs: 0 }, { retries: 9 }]) {
    assert.throws(() => new sdk.Ecoparcel(options), Error, JSON.stringify(options));
  }
  const { client, sent } = makeClient([reply(200, { items: [] })], { apiKey: undefined, baseUrl: "http://localhost:8000" });
  await client.listWebhooks();
  assert.deepEqual([sent[0].url.origin, sent[0].init.headers.Authorization], ["http://localhost:8000", undefined]);
});

test("paginate reads every page", async () => {
  const pages = [100, 30].map((size) => reply(200, { items: Array(size).fill({ id: "K7M2QX" }), count: 130 }));
  const { client, sent } = makeClient(pages);
  const rows = [];
  for await (const row of sdk.paginate((page) => client.listOrders({ is_paid: true, ...page }))) rows.push(row.id);
  assert.equal(rows.length, 130);
  assert.deepEqual(sent.map(({ url }) => url.search), ["?is_paid=true&limit=100&offset=0", "?is_paid=true&limit=100&offset=100"]);
});

const withAbsent = (event, absent) => ({ ...event, data: { ...absent, ...event.data } });

test("webhook vectors", async (t) => {
  const { vectors, secret, now } = read("webhooks.json");
  for (const { name, body, headers, valid, absent } of vectors) {
    await t.test(name, async () => {
      if (!valid) return assert.rejects(sdk.verifyWebhook(body, headers, secret, { now }), { name: "WebhookVerificationError" });
      assert.deepEqual(await sdk.verifyWebhook(new TextEncoder().encode(body), new Headers(headers), secret, { now }), withAbsent(JSON.parse(body), absent));
    });
  }
  for (const empty of ["", "whsec_", "whsec_***"]) await assert.rejects(sdk.verifyWebhook("{}", {}, empty), TypeError);
});

/** The first answer of a fixture, with some fields of its body changed. */
function success(name, changes = {}) {
  const [response] = read(`cases/${name}.json`).responses;
  return fixtureReply(response.body ? { ...response, body: { ...response.body, ...changes } } : response);
}

/** The error envelope of one code. */
function refused(code, details = {}, headers = {}) {
  const { status, message } = read("errors.json")[code];
  return reply(status, { error: { code, message, details } }, headers);
}

test("recipes", async (t) => {
  const create = "POST /api/v2/orders";
  const paid = { reference: "1042", pay: true };
  const wrong = "The request does not match the schema.";
  const tracked = "K7M2QX01 in_transit: Parcel arrived at the sorting centre";
  const { argv } = process;
  const [home, folder] = [process.cwd(), mkdtempSync(join(tmpdir(), "ecoparcel-"))];
  t.after(() => { process.argv = argv; process.chdir(home); rmSync(folder, { recursive: true }); });
  process.chdir(folder);
  process.env.ECOPARCEL_API_KEY = "ecp_test_fixture";

  for (const [index, [name, args, replies, requests, printed]] of [
    ["quickstart", [], [success("create_order")], [[create, paid]], ["K7M2QX new 12.40 https://www.ecoparcel.eu/tracking/K7M2QX/"]],
    ["quote", [], [success("get_quote")], [["POST /api/v2/quotes"]],
      ["door_to_door economy: 12.40 EUR, 2-4 working days", "locker_to_locker: A parcel is heavier than we take."]],
    ["parcel_locker", [],
      [success("create_order.draft"), success("list_service_points"), success("pay_order.locker")],
      [[create, { transportation_type: "locker_to_locker", pay: undefined }], ["GET /api/v2/service-points?order=K7M2QX"],
        ["POST /api/v2/orders/K7M2QX/pay", { shipper_point: "90211", consignee_point: "184223", expected_total: "12.40" }]],
      ["K7M2QX new: to Locker Invalidenstr., Invalidenstr. 50, Berlin"]],
    ["track", ["K7M2QX"], [success("get_tracking")], [["GET /api/v2/tracking/K7M2QX"]], [tracked]],
    ["track", ["K7M2QX", "10115"], [success("get_tracking")], [["GET /api/v2/tracking/K7M2QX?postcode=10115"]], [tracked]],
    ...[
      [success("create_order.validation_error"), `parcels.0.value: ${wrong}\nconsignee.postcode: ${wrong}`],
      [refused("price_changed", { total: "13.10" }), "Nothing was charged. The price is now 13.10 EUR: ask before you pay it."],
      [refused("payment_failed"), "Not paid. The payment was refused. Nothing was charged."],
      [refused("rate_limited", {}, { "Retry-After": "120" }), "Too many requests. Run this again in 120 seconds."],
    ].map(([refusal, explanation]) => ["errors", [], [refusal], [[create, { ...paid, expected_total: "12.40" }]], [explanation]]),
  ].entries()) {
    await t.test(`${name}: ${printed[0]}`, async (t) => {
      const sent = [];
      const log = t.mock.method(console, "log", () => {});
      t.mock.method(globalThis, "fetch", async (url, init) => { sent.push({ url, init }); return replies[sent.length - 1](); });
      process.argv = [argv[0], name, ...args];
      // The query makes Node run the file again instead of returning the module it has.
      await withoutWaiting(() => import(`../examples/${name}.mjs?${index}`));
      assert.deepEqual(log.mock.calls.map((call) => call.arguments.join(" ")), printed);
      assert.deepEqual(sent.map(({ url, init }) => `${init.method} ${url.pathname}${url.search}`), requests.map(([line]) => line));
      for (const [position, [, fields = {}]] of requests.entries()) {
        const { body = "{}" } = sent[position].init;
        assert.deepEqual(Object.fromEntries(Object.keys(fields).map((field) => [field, JSON.parse(body)[field]])), fields);
      }
      if (name === "quickstart") assert.equal(readFileSync("K7M2QX.pdf", "latin1"), "%PDF-1.7\n");
    });
  }
});

test("the webhook recipe handles a genuine event once and refuses a forged one", async (t) => {
  const { vectors, secret, now } = read("webhooks.json");
  const { body, headers } = vectors.find(({ name }) => name === "label.ready");
  const { listen } = Server.prototype;
  const log = t.mock.method(console, "log", () => {});
  t.mock.method(Date, "now", () => now * 1000);
  const started = new Promise((resolve) => {
    t.mock.method(Server.prototype, "listen", function () { listen.call(this, 0, "127.0.0.1", () => resolve(this)); });
  });
  process.env.ECOPARCEL_WEBHOOK_SECRET = secret;
  await import("../examples/webhooks.mjs");
  const server = await started;
  const statuses = [];
  for (const sentHeaders of [headers, headers, { ...headers, "webhook-signature": "v1,AAAA" }]) {
    const answer = await fetch(`http://127.0.0.1:${server.address().port}`, { method: "POST", headers: sentHeaders, body });
    statuses.push(answer.status);
  }
  server.closeAllConnections();
  server.close();
  assert.deepEqual(statuses, [200, 200, 400]);
  assert.deepEqual(log.mock.calls.map((call) => call.arguments[0]), ["K7M2QX: the label can be downloaded"]);
});
