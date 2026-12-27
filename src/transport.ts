import { EcoparcelError, InvalidResponse, TransportError, errorClass } from "./errors.js";
import type { ErrorFields } from "./errors.js";
import { SDK_VERSION } from "./api.js";

/** Settings of one call. */
export interface RequestOptions {
  signal?: AbortSignal;
  /** Replaces the client's timeout per attempt. */
  timeoutMs?: number;
  /** Replaces the client's number of retries. */
  retries?: number;
}

/** Settings of one write that takes an Idempotency-Key. */
export interface WriteOptions extends RequestOptions {
  /** Your own key. Without one the SDK makes a new key per call and keeps it across retries. */
  idempotencyKey?: string;
}

/** Settings of the client. */
export interface EcoparcelOptions {
  /** Without a key only the public operations answer. Never put a secret key in a web page. */
  apiKey?: string;
  baseUrl?: string;
  /** Per attempt, and the longest wait before a retry. Defaults to 90 seconds: creating and paying wait up to 60 for the label. */
  timeoutMs?: number;
  /** Extra attempts after a 429, a 5xx or a network failure, for reads and writes with a key. Defaults to 2. */
  retries?: number;
  /** Replaces fetch, for tests or a proxy. */
  fetch?: typeof globalThis.fetch;
}

type QueryValue = string | number | boolean | null | undefined;
type Answer = "json" | "file" | "nothing" | "any";

interface Input {
  path?: readonly (string | number)[];
  query?: object;
  body?: unknown;
  /** What the fields read as that the API leaves out. */
  absent?: object;
  /** The operation takes an Idempotency-Key. */
  keyed?: boolean;
  /** A POST that changes nothing, so it is safe to repeat. */
  readOnly?: boolean;
  options?: WriteOptions;
}

export type Send = <Result>(method: string, path: string, answer: Answer, input: Input) => Promise<Result>;

interface Limits {
  signal?: AbortSignal;
  timeoutMs: number;
  attempts: number;
}

export const METHODS: readonly string[] = ["GET", "PUT", "DELETE", "POST", "PATCH"];
const idempotentMethods = new Set(["GET", "PUT", "DELETE"]);
const retryStatuses = new Set([429, 500, 502, 503, 504]);
const apiPath = /^\/api\/(?:[A-Za-z0-9._~!$&'()*+,;=:@\/-]|%[0-9A-Fa-f]{2})*$/;
const dotSegment = /(?:\/|%2f|%5c)(?:\.|%2e){1,2}(?:\/|%2f|%5c|$)/i;

/** Keep the key on the API: no host, query, fragment or dot segment, also percent-encoded. */
export function requireApiPath(path: string): string {
  if (!apiPath.test(path) || dotSegment.test(path)) {
    throw new TypeError("Expected a percent-encoded path under /api/ without a query, fragment or dot segments");
  }
  return path;
}

function requireOrigin(baseUrl: string): string {
  const url = new URL(baseUrl);
  const isLocal = url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
  if ((url.protocol !== "https:" && !isLocal) || url.username || url.password || url.pathname !== "/" || /[?#]/.test(baseUrl)) {
    throw new TypeError("Expected an https:// address without credentials, path, query or fragment");
  }
  return url.origin;
}

function requireLimits(timeoutMs: number, retries: number): void {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2_147_483_647) throw new RangeError("Expected a positive timeoutMs");
  if (!Number.isInteger(retries) || retries < 0 || retries > 5) throw new RangeError("Expected zero to five retries");
}

function fillPath(template: string, values: readonly (string | number)[]): string {
  const rest = [...values];
  return template.replace(/\{\w+\}/g, () => {
    const value = String(rest.shift() ?? "");
    if (value === "" || value === "." || value === "..") throw new TypeError("Expected a non-empty id");
    return encodeURIComponent(value);
  });
}

function makeUrl(origin: string, path: string, query: object = {}): URL {
  const url = new URL(path, origin);
  for (const [name, value] of Object.entries(query) as [string, QueryValue | readonly QueryValue[]][]) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined && item !== null) url.searchParams.append(name, String(item));
    }
  }
  return url;
}

/** A Retry-After or RateLimit-Reset header in seconds from now. */
function headerSeconds(value: string | null): number | null {
  if (!value) return null;
  const seconds = /^\d+$/.test(value) ? Number(value) : (Date.parse(value) - Date.now()) / 1000;
  return Number.isFinite(seconds) ? Math.max(0, seconds) : null;
}

/** How long the API asks to wait. RateLimit-Reset is on every answer and only counts on a 429. */
function serverWait(response: Response): number | null {
  const wait = headerSeconds(response.headers.get("Retry-After"));
  return wait === null && response.status === 429 ? headerSeconds(response.headers.get("RateLimit-Reset")) : wait;
}

function backoff(attempt: number): number {
  return (250 + Math.random() * 250) * 2 ** attempt;
}

function sleep(delay: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const cancel = (): void => {
      clearTimeout(timer);
      reject(new TransportError("cancelled"));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", cancel);
      resolve();
    }, delay);
    signal?.addEventListener("abort", cancel, { once: true });
    if (signal?.aborted) cancel();
  });
}

async function refusal(response: Response): Promise<EcoparcelError> {
  const body: unknown = await response.json().catch(() => null);
  const found = typeof body === "object" && body !== null && "error" in body ? body.error : null;
  const error = (typeof found === "object" && found !== null && "code" in found && typeof found.code === "string" ? found : {}) as ErrorFields;
  const fields = { ...error, request_id: error.request_id ?? response.headers.get("Request-Id") };
  return new (errorClass(response.status, error.code))(response.status, fields, serverWait(response));
}

async function decode(response: Response, answer: Answer): Promise<unknown> {
  if (answer === "nothing") return undefined;
  if (answer === "file") return new Uint8Array(await response.arrayBuffer());
  const text = await response.text();
  if (text === "" && answer === "any") return null;
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new InvalidResponse(`HTTP ${response.status} without JSON`, { cause });
  }
}

/** One attempt: the decoded success, or the milliseconds to wait before the next one. */
async function attemptOnce(
  fetchRequest: typeof globalThis.fetch, url: URL, init: RequestInit, answer: Answer, limits: Limits, attempt: number,
): Promise<{ result: unknown } | { wait: number }> {
  const isLast = attempt === limits.attempts - 1;
  const timeout = AbortSignal.timeout(limits.timeoutMs);
  const signal = limits.signal ? AbortSignal.any([limits.signal, timeout]) : timeout;
  try {
    const response = await fetchRequest(url, { ...init, signal });
    if (response.ok) return { result: await decode(response, answer) };
    const wait = Math.max(backoff(attempt), (serverWait(response) ?? 0) * 1000);
    if (isLast || !retryStatuses.has(response.status) || wait > limits.timeoutMs) throw await refusal(response);
    await response.body?.cancel();
    return { wait };
  } catch (cause) {
    if (limits.signal?.aborted) throw new TransportError("cancelled", { cause });
    if (cause instanceof EcoparcelError) throw cause;
    if (isLast) throw new TransportError(timeout.aborted ? "timeout" : "network", { cause });
    return { wait: backoff(attempt) };
  }
}

function makeHeaders(apiKey: string | undefined): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json, */*;q=0.5" };
  if (apiKey !== undefined) {
    if (!/^[!-~]+$/.test(apiKey)) throw new TypeError("Expected an API key without spaces");
    headers.Authorization = `Bearer ${apiKey}`;
  }
  // A browser would ask the API to allow this header and be refused.
  if (typeof document === "undefined") headers["User-Agent"] = `ecoparcel-node/${SDK_VERSION}`;
  return headers;
}

/** The function every operation goes through. All attempts of a write carry the same key. */
export function createSend(settings: EcoparcelOptions): Send {
  const { baseUrl = "https://www.ecoparcel.eu", timeoutMs = 90_000, retries = 2, fetch: fetchRequest = globalThis.fetch } = settings;
  const origin = requireOrigin(baseUrl);
  const shared = makeHeaders(settings.apiKey);
  requireLimits(timeoutMs, retries);
  return async function send<Result>(method: string, path: string, answer: Answer, input: Input): Promise<Result> {
    const options = input.options ?? {};
    const limits = { timeoutMs: options.timeoutMs ?? timeoutMs, retries: options.retries ?? retries };
    requireLimits(limits.timeoutMs, limits.retries);
    const url = makeUrl(origin, fillPath(path, input.path ?? []), input.query);
    const idempotencyKey = options.idempotencyKey ?? (input.keyed ? crypto.randomUUID() : undefined);
    if (idempotencyKey === "") throw new TypeError("Expected a non-empty idempotencyKey");
    const headers = { ...shared, ...(idempotencyKey && { "Idempotency-Key": idempotencyKey }) };
    const init = { method, redirect: "manual", headers, ...makeBody(input, headers) } satisfies RequestInit;
    const attempts = idempotentMethods.has(method) || input.readOnly || idempotencyKey ? limits.retries + 1 : 1;
    try {
      const result = await runAttempts(fetchRequest, url, init, answer, { signal: options.signal, timeoutMs: limits.timeoutMs, attempts });
      return (input.absent ? { ...input.absent, ...result as object } : result) as Result;
    } catch (error) {
      if (error instanceof EcoparcelError) error.idempotencyKey = idempotencyKey;
      throw error;
    }
  };
}

function makeBody(input: Input, headers: Record<string, string>): { body?: string } {
  if (input.body === undefined) return {};
  headers["Content-Type"] = "application/json";
  return { body: JSON.stringify(input.body) };
}

async function runAttempts(
  fetchRequest: typeof globalThis.fetch, url: URL, init: RequestInit, answer: Answer, limits: Limits,
): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    const outcome = await attemptOnce(fetchRequest, url, init, answer, limits, attempt);
    if ("result" in outcome) return outcome.result;
    await sleep(outcome.wait, limits.signal);
  }
}
