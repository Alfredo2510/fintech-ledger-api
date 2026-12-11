# ADR 0001 — Money is an integer number of minor units, sent as a string

**Status:** accepted

## Context
Floating point cannot represent most decimal amounts exactly (`0.1 + 0.2 !== 0.3`).
A ledger that rounds even one centavo wrong stops balancing. JavaScript numbers are
also only safe up to 2^53, and JSON parsers in other languages may turn large numbers into floats.

## Decision
- Store and compute amounts as **integer minor units** (centavos) using `bigint`.
- Send them over the wire as **strings**: `"1050"` means 10.50 MXN. Both REST and gRPC.
- Limit amounts to the signed 64-bit range so they fit in Postgres `BIGINT` and protobuf `int64`.
- Every amount travels with its ISO 4217 `currency`; the API rejects postings whose currency
  does not match the account (`CURRENCY_MISMATCH`).

## Consequences
- No rounding errors anywhere in the system.
- Clients format amounts for display (divide by 10^exponent of the currency).
- Currencies with 3 decimals (e.g. KWD) work the same way; the exponent is a client concern.
