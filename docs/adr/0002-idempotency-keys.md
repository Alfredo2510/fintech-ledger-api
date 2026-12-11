# ADR 0002 — Every money movement requires an Idempotency-Key

**Status:** accepted

## Context
Networks fail after the server has done the work but before the client sees the response.
The client cannot know whether the deposit happened, so it retries. Without protection the
customer is credited twice.

## Decision
Follow the IETF draft [`Idempotency-Key` HTTP header](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/):

| Situation | Response |
|---|---|
| New key | Process; store `(scope, key) → fingerprint, resource id` |
| Same key, same body | Return the stored resource, `201` + `Idempotent-Replayed: true` |
| Same key, different body | `422 IDEMPOTENCY_KEY_REUSED` |
| Same key, first request still running | `409 REQUEST_IN_PROGRESS` |
| Missing key on `POST /transactions` or reversals | `400 IDEMPOTENCY_KEY_REQUIRED` |

- The fingerprint is a SHA-256 of the canonical JSON body (key order does not matter).
- Keys are scoped per operation (`post_transaction`, `reverse_transaction:<id>`), so the same
  key can be used for different operations without collisions.
- If processing fails with a business error, the key is released so the client can correct
  the request and retry with the same key.
- The logic lives in the application service, so REST and gRPC (`idempotency_key` field) behave the same.

## Consequences
- Retries are always safe; clients can use exponential backoff without fear.
- The replay returns the resource as it is now (e.g. `reversed_by` may have been filled in
  since), not a byte-for-byte copy of the first response. Good enough for this domain.
- In production, records need a TTL (e.g. 24 h) and a unique index on `(scope, key)`;
  the unique index is what makes the "reserve key" step race-free across several instances.
