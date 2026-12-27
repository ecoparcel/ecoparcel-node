import { Operations } from "./api.js";
import { METHODS, createSend, requireApiPath } from "./transport.js";
import type { EcoparcelOptions, WriteOptions } from "./transport.js";

/** Input of a call to any API path. */
export interface AnyRequestOptions extends WriteOptions {
  /** A list repeats its name. */
  query?: Record<string, unknown>;
  body?: unknown;
}

/** Every operation of the Ecoparcel API. */
export class Ecoparcel extends Operations {
  constructor(options: EcoparcelOptions = {}) {
    super(createSend(options));
  }

  /**
   * Call any API path and return its JSON, or null for an empty answer. SDK versioning does not cover these answers.
   * No Idempotency-Key is added here. Pass one only where the operation documents it: it also allows retries of the write.
   */
  async request(method: string, path: string, { query, body, ...options }: AnyRequestOptions = {}): Promise<unknown> {
    if (!METHODS.includes(method)) throw new TypeError(`Expected one of ${METHODS.join(", ")}`);
    return this.send(method, requireApiPath(path), "any", { query, body, options });
  }
}
