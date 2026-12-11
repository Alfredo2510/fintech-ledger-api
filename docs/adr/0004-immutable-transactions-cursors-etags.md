# ADR 0004 — Immutable transactions, cursor pagination and ETags

**Status:** accepted

## Immutable transactions
Auditors and regulators need to see what happened, including mistakes. Transactions therefore
have no `PUT` or `DELETE`. To undo one, clients `POST /v1/transactions/{id}/reversals`, which posts
the same amounts in the opposite direction and links both records (`reverses` / `reversed_by`).
A transaction can be reversed once; a reversal cannot be reversed.

## Cursor (keyset) pagination
`OFFSET` pagination skips or repeats rows when new rows arrive between page requests, and gets slower
the deeper you go. Lists here use an opaque `cursor` that encodes the last seen sequence number:
`WHERE seq > :cursor ORDER BY seq LIMIT :limit + 1`. The extra row tells us whether `next_cursor`
should be returned. Clients must treat the cursor as opaque so the encoding can change.

## ETags and optimistic concurrency
`GET /v1/accounts/{id}` returns `ETag: "v<version>"`.
- `If-None-Match` → `304 Not Modified` when nothing changed (saves bandwidth for polling apps).
- `PATCH` requires `If-Match`. Missing → `428`; stale → `412`. This prevents the "lost update"
  problem when two operators edit the same account at the same time.

Balance changes also bump the version, because the balance is part of the representation.
