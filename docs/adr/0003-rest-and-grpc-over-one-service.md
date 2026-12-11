# ADR 0003 — REST for partners, gRPC for internal services, one application service

**Status:** accepted

## Context
Mobile apps, web dashboards and partner integrations expect JSON over HTTP with good docs.
Internal services (payments, risk, notifications) want strict contracts, low latency and streaming.

## Decision
- **REST** (`/v1`, Fastify + TypeBox) for external consumers. The OpenAPI 3.1 document is generated
  from the same schemas that validate requests, so docs cannot drift from the code. CI fails if
  the committed `openapi.json` is out of date.
- **gRPC** (`ledger.v1`, `@grpc/grpc-js`) for internal consumers, including a server-streaming
  RPC (`WatchAccountEntries`) that pushes new entries in real time. Server reflection is enabled so
  `grpcurl` and Postman can explore it. TypeScript types are generated from the `.proto` (`npm run proto:gen`).
- Both transports are thin adapters over **one** `LedgerService`. Validation rules, idempotency and
  error codes live there, so the two APIs cannot disagree.

## Versioning
- REST: major version in the path (`/v1`). Additive changes (new optional fields, new endpoints)
  do not bump it; breaking changes go to `/v2` while `/v1` keeps running.
- gRPC: version in the package (`ledger.v1`). Never reuse or renumber a field; add new fields with
  new numbers and reserve removed ones.

## Consequences
- More code than a single transport, but each adapter is small (mapping only).
- gRPC enums use the `TYPE_UNSPECIFIED = 0` convention so a missing value is detectable.
