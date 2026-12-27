import { WebhookVerificationError } from "./errors.js";
import { absentInEvents } from "./api.js";
import type { WebhookEvent } from "./api.js";

/** The headers of a delivery: a Headers object, or the plain object of Node and Express. */
export type WebhookHeaders = Headers | Record<string, string | string[] | undefined>;

export interface WebhookOptions {
  /** Oldest accepted age in seconds. Defaults to 300. */
  tolerance?: number;
  /** The current Unix time in seconds, for tests. */
  now?: number;
}

function decodeBase64(text: string): Uint8Array<ArrayBuffer> | null {
  try {
    return Uint8Array.from(atob(text), (character) => character.charCodeAt(0));
  } catch {
    return null;
  }
}

/** An empty key would accept anyone's signature. */
function signingKey(secret: string): Uint8Array<ArrayBuffer> {
  const key = decodeBase64(secret.replace(/^whsec_/, ""));
  if (!key || key.length < 16) throw new TypeError("Expected the whsec_ secret of the webhook endpoint");
  return key;
}

function readHeader(headers: WebhookHeaders, name: string): string {
  if (headers instanceof Headers) return headers.get(name) ?? "";
  const value = Object.entries(headers).find(([key]) => key.toLowerCase() === name)?.[1];
  return (Array.isArray(value) ? value.join(" ") : value) ?? "";
}

function requireRecent(timestamp: string, { tolerance = 300, now = Date.now() / 1000 }: WebhookOptions): void {
  if (!/^\d+$/.test(timestamp) || Math.abs(now - Number(timestamp)) > tolerance) {
    throw new WebhookVerificationError("The webhook timestamp is missing or outside the tolerance");
  }
}

/** Web Crypto compares in constant time. */
async function matches(key: CryptoKey, signatures: string, signed: Uint8Array<ArrayBuffer>): Promise<boolean> {
  for (const item of signatures.split(" ")) {
    const signature = item.startsWith("v1,") ? decodeBase64(item.slice(3)) : null;
    if (signature && await crypto.subtle.verify("HMAC", key, signature, signed)) return true;
  }
  return false;
}

/**
 * Return the event of a genuine delivery, or reject with `WebhookVerificationError` (Standard Webhooks, HMAC-SHA256).
 * Pass the raw request body, not a parsed one.
 */
export async function verifyWebhook(body: string | Uint8Array, headers: WebhookHeaders, secret: string, options: WebhookOptions = {}): Promise<WebhookEvent> {
  const key = await crypto.subtle.importKey("raw", signingKey(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const timestamp = readHeader(headers, "webhook-timestamp");
  requireRecent(timestamp, options);
  const raw = typeof body === "string" ? new TextEncoder().encode(body) : body;
  const prefix = new TextEncoder().encode(`${readHeader(headers, "webhook-id")}.${timestamp}.`);
  const signed = new Uint8Array(prefix.length + raw.length);
  signed.set(prefix);
  signed.set(raw, prefix.length);
  if (!await matches(key, readHeader(headers, "webhook-signature"), signed)) throw new WebhookVerificationError("No webhook signature matches");
  try {
    const event = JSON.parse(new TextDecoder().decode(raw));
    const absent = absentInEvents[event.type];
    return (absent ? { ...event, data: { ...absent(), ...event.data } } : event) as WebhookEvent;
  } catch (cause) {
    throw new WebhookVerificationError("The webhook body is not an event", { cause });
  }
}
