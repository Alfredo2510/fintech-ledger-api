# Fintech Ledger API

[![CI](https://github.com/Alfredo2510/fintech-ledger-api/actions/workflows/ci.yml/badge.svg)](https://github.com/Alfredo2510/fintech-ledger-api/actions/workflows/ci.yml)
![Node](https://img.shields.io/badge/node-22%2B-339933)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![License](https://img.shields.io/badge/license-MIT-blue)

**A double-entry ledger for a digital wallet, exposed over REST (OpenAPI 3.1) and gRPC from one shared core.**

> 🇲🇽 [Leer en español](README.es.md)

This is project **1 of 11** in my *Fintech Backend* series, where each repo focuses on one backend skill
using the same domain: a digital wallet / payments platform. This one is about **API design**.

## What it demonstrates

| API design concern | How it is handled here |
|---|---|
| Resource modelling | `accounts`, `transactions`, `entries`; transactions are immutable, fixed with `/reversals` |
| Correct money handling | Integer minor units as strings (`"1050"` = $10.50), `bigint` internally, currency on every posting |
| Safe retries | `Idempotency-Key` on every money movement: replay, payload mismatch and in-flight detection |
| Errors | RFC 9457 Problem Details with stable machine-readable `code` + field-level `errors[]` |
| Pagination | Opaque keyset cursors (`next_cursor`), stable under concurrent inserts |
| Concurrency control | `ETag` / `If-Match` (412, 428) and `If-None-Match` (304) |
| Contract-first docs | OpenAPI 3.1 generated from the validation schemas; Swagger UI at `/docs`; CI checks drift |
| Strict input | Unknown fields are rejected, not silently dropped |
| gRPC | `ledger.v1` proto, generated TS types, status-code mapping, **server streaming**, reflection |
| Versioning | `/v1` in the path, `ledger.v1` package; additive-change rules in [ADR 0003](docs/adr/0003-rest-and-grpc-over-one-service.md) |
| Ops basics | `x-request-id`, rate limiting with `x-ratelimit-*` headers, health check, graceful shutdown |

## Architecture

```mermaid
flowchart LR
  subgraph Clients
    A[Mobile / Web / Partners]
    B[Internal services]
  end
  A -- "REST + JSON<br/>:3000/v1" --> H[Fastify adapter<br/>TypeBox schemas → OpenAPI]
  B -- "gRPC / HTTP2<br/>:50051" --> G[gRPC adapter<br/>ledger.v1 proto]
  H --> S[LedgerService<br/>rules · idempotency · errors]
  G --> S
  S --> P[(LedgerStore port)]
  P --> M[In-memory adapter]
  P -.-> PG[(Postgres adapter<br/>see fintech-transactions-db)]
```

The domain (`src/domain`) has no framework imports. Both transports are thin mapping layers, so the
REST and gRPC APIs cannot drift apart in behaviour.

## Quick start

```bash
git clone https://github.com/Alfredo2510/fintech-ledger-api.git
cd fintech-ledger-api
npm install
npm run dev          # REST on :3000 (docs at http://localhost:3000/docs), gRPC on :50051
```

Or with Docker:

```bash
docker build -t fintech-ledger-api .
docker run -p 3000:3000 -p 50051:50051 fintech-ledger-api
```

## REST in 60 seconds

```bash
# 1. Accounts: the bank's cash (asset) and Ana's wallet (liability: we owe her that money)
CASH=$(curl -s localhost:3000/v1/accounts -H 'content-type: application/json' \
  -d '{"name":"Bank cash","type":"asset","currency":"MXN"}' | jq -r .id)
WALLET=$(curl -s localhost:3000/v1/accounts -H 'content-type: application/json' \
  -d '{"name":"Wallet - Ana","type":"liability","currency":"MXN"}' | jq -r .id)

# 2. Ana deposits 1,500.00 MXN. Run it twice: the second call is replayed, not double-posted.
curl -i localhost:3000/v1/transactions -H 'content-type: application/json' \
  -H 'Idempotency-Key: dep-001' -d "{
    \"description\": \"Deposit via SPEI\",
    \"postings\": [
      {\"account_id\": \"$CASH\",   \"direction\": \"debit\",  \"amount\": \"150000\", \"currency\": \"MXN\"},
      {\"account_id\": \"$WALLET\", \"direction\": \"credit\", \"amount\": \"150000\", \"currency\": \"MXN\"}
    ]}"

# 3. Statement and trial balance
curl -s localhost:3000/v1/accounts/$WALLET/entries | jq
curl -s localhost:3000/v1/reports/trial-balance | jq
```

More examples (fees, reversals, PATCH with `If-Match`) are in [`requests.http`](requests.http).

### Endpoints

| Method | Path | Notes |
|---|---|---|
| `POST` | `/v1/accounts` | Optional `Idempotency-Key`; returns `Location` + `ETag` |
| `GET` | `/v1/accounts` | `?type=&currency=&limit=&cursor=` |
| `GET` | `/v1/accounts/{id}` | `If-None-Match` → `304` |
| `PATCH` | `/v1/accounts/{id}` | Requires `If-Match`; accepts `application/merge-patch+json` |
| `GET` | `/v1/accounts/{id}/entries` | Account statement with running balance |
| `POST` | `/v1/transactions` | **Requires** `Idempotency-Key`; atomic and balanced |
| `GET` | `/v1/transactions` | `?account_id=&limit=&cursor=` |
| `GET` | `/v1/transactions/{id}` | |
| `POST` | `/v1/transactions/{id}/reversals` | **Requires** `Idempotency-Key` |
| `GET` | `/v1/reports/trial-balance` | Total debits vs credits per currency |

Full contract: [`openapi.json`](openapi.json) · Error codes: [`docs/errors.md`](docs/errors.md)

## gRPC

Contract: [`proto/ledger/v1/ledger.proto`](proto/ledger/v1/ledger.proto). Reflection is on, so no proto file is needed:

```bash
grpcurl -plaintext localhost:50051 list ledger.v1.LedgerService
grpcurl -plaintext -d '{"name":"Cash","type":"ACCOUNT_TYPE_ASSET","currency":"MXN"}' \
  localhost:50051 ledger.v1.LedgerService/CreateAccount
```

Or run the demo client, which opens a server stream on a wallet and posts a deposit:

```bash
npm run grpc:client
```

Business errors map to canonical status codes (`NOT_FOUND`, `INVALID_ARGUMENT`, `FAILED_PRECONDITION`,
`ABORTED`) and carry the same stable code as REST in the `error-code` trailer.

## Accounting model (short version)

Every transaction has at least two postings and, **per currency, debits = credits**. Balances are kept in
each account's normal direction:

| Type | Increases with | Example |
|---|---|---|
| asset | debit | Money in our bank account |
| liability | credit | Customer wallets (money we owe) |
| equity | credit | Owner's capital |
| revenue | credit | Fees we charge |
| expense | debit | Payment processor costs |

Accounts reject negative balances unless created with `allow_negative_balance: true`
(useful for external/clearing accounts).

## Design decisions

- [ADR 0001 — Money as integer minor units](docs/adr/0001-money-as-integer-minor-units.md)
- [ADR 0002 — Idempotency keys](docs/adr/0002-idempotency-keys.md)
- [ADR 0003 — REST and gRPC over one service](docs/adr/0003-rest-and-grpc-over-one-service.md)
- [ADR 0004 — Immutable transactions, cursors and ETags](docs/adr/0004-immutable-transactions-cursors-etags.md)

## Testing

```bash
npm test            # 33 tests: domain rules, REST contract, gRPC (unary + streaming)
npm run typecheck
```

Highlights: concurrent retries with the same key post exactly once; two concurrent spends cannot
overdraw a wallet; pagination returns every row exactly once.

## Project structure

```
src/
  domain/      pure rules: types, money parsing, double-entry checks, error codes
  app/         LedgerService (use cases), idempotency, pagination, store port
  infra/       in-memory store adapter
  http/        Fastify routes, TypeBox schemas, DTO mapping, problem+json handler
  grpc/        gRPC server, proto mappers, generated types
proto/         ledger.v1 contract
test/          vitest suites
docs/          ADRs and error catalogue
```

## Limitations and next steps

- Storage is in memory to keep the focus on API design; the repository port is ready for a Postgres adapter
  (row locks with `SELECT ... FOR UPDATE`, unique index on idempotency keys).
- No authentication here on purpose: that is the next repo, `fintech-auth-service` (OAuth2, OIDC, JWT, passkeys).

## The Fintech Backend series

| # | Skill | Repo |
|---|---|---|
| 1 | API design (REST / gRPC) | **fintech-ledger-api** (this repo) |
| 2 | Authentication & authorization | [fintech-auth-service](https://github.com/Alfredo2510/fintech-auth-service) |
| 3 | Databases (SQL, NoSQL, sharding, indexing) | [fintech-transactions-db](https://github.com/Alfredo2510/fintech-transactions-db) |
| 4 | Caching | coming soon |
| 5 | Event-driven systems | coming soon |
| 6 | Concurrency & async | coming soon |
| 7 | Distributed systems | coming soon |
| 8 | Security | coming soon |
| 9 | Observability | coming soon |
| 10 | Cloud & deployment | coming soon |
| 11 | AI integration | coming soon |

## License

MIT
