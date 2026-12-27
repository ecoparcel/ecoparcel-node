/** Base of every failed call. */
export class EcoparcelError extends Error {
  override name = "EcoparcelError";
  /** The key the write was sent with. Pass it again to repeat the write safely. */
  idempotencyKey?: string;
}

/** No usable answer. A write may have reached the API: repeat it only with the same `idempotencyKey`. */
export class TransportError extends EcoparcelError {
  override name = "TransportError";

  constructor(public readonly reason: "network" | "timeout" | "cancelled", options?: ErrorOptions) {
    super(`No answer from the API (${reason})`, options);
  }
}

/** A success status with a body that is not what the contract says. */
export class InvalidResponse extends EcoparcelError {
  override name = "InvalidResponse";
}

/** The delivery is not from Ecoparcel, was changed, or is too old. */
export class WebhookVerificationError extends EcoparcelError {
  override name = "WebhookVerificationError";
}

/** One wrong or missing field. */
export interface FieldProblem {
  field: string;
  message: string;
}

/** The fields of the error envelope. */
export interface ErrorFields {
  code?: string;
  message?: string;
  field?: string | null;
  errors?: FieldProblem[];
  request_id?: string | null;
  details?: Record<string, unknown>;
}

/** The API refused the call. `field` is the first wrong field, `errors` lists every one. Branch on the class, or on `code` for one exact reason. */
export class ApiError extends EcoparcelError {
  override name = "ApiError";
  readonly code: string;
  readonly field: string | null;
  readonly errors: FieldProblem[];
  readonly requestId: string | null;
  readonly details: Record<string, unknown>;

  constructor(public readonly status: number, error: ErrorFields, public readonly retryAfter: number | null = null) {
    super(error.message || `HTTP ${status} without an error body`);
    this.code = error.code || "unexpected_response";
    this.field = error.field ?? null;
    this.errors = error.errors ?? [];
    this.requestId = error.request_id ?? null;
    this.details = error.details ?? {};
  }
}

/** 400: the request could not be read. */
export class BadRequestError extends ApiError {
  override name = "BadRequestError";
}

/** 401: the key is missing, wrong, expired or revoked. */
export class AuthenticationError extends ApiError {
  override name = "AuthenticationError";
}

/** 402: the balance is too low or the payment was refused. Nothing was charged. */
export class PaymentError extends ApiError {
  override name = "PaymentError";
}

/** 403: a missing scope, or a secret key sent from a web page. */
export class PermissionDeniedError extends ApiError {
  override name = "PermissionDeniedError";
}

/** 404: nothing with this id belongs to the account. */
export class NotFoundError extends ApiError {
  override name = "NotFoundError";
}

/** 409: the state of the resource does not allow this. */
export class ConflictError extends ApiError {
  override name = "ConflictError";
}

/** 409: the Idempotency-Key was used for another request, or its first request is still running. */
export class IdempotencyError extends ConflictError {
  override name = "IdempotencyError";
}

/** 409: the price is no longer `expected_total`. Nothing was charged; `details` holds the new price. */
export class PriceChangedError extends ConflictError {
  override name = "PriceChangedError";
}

/** 422: something is missing or wrong (see `errors`), or no service covers the route. */
export class ValidationError extends ApiError {
  override name = "ValidationError";
}

/** 429: too many requests. `retryAfter` says how many seconds to wait. */
export class RateLimitError extends ApiError {
  override name = "RateLimitError";
}

/** 5xx: something failed on our side. Read the resource before you repeat a write without a key. */
export class ServerError extends ApiError {
  override name = "ServerError";
}

const codeErrors: ReadonlyMap<string, typeof ApiError> = new Map<string, typeof ApiError>([
  ["idempotency_conflict", IdempotencyError],
  ["idempotency_in_progress", IdempotencyError],
  ["price_changed", PriceChangedError],
]);

const statusErrors: ReadonlyMap<number, typeof ApiError> = new Map<number, typeof ApiError>([
  [400, BadRequestError],
  [401, AuthenticationError],
  [402, PaymentError],
  [403, PermissionDeniedError],
  [404, NotFoundError],
  [409, ConflictError],
  [422, ValidationError],
  [429, RateLimitError],
]);

/** The class of a refusal; a code this version does not know falls back to its status. */
export function errorClass(status: number, code = ""): typeof ApiError {
  return codeErrors.get(code) ?? statusErrors.get(status) ?? (status >= 500 ? ServerError : ApiError);
}
