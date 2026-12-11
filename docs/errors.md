# Error catalogue

Every REST error is returned as `application/problem+json` ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)):

```json
{
  "type": "https://github.com/Alfredo2510/fintech-ledger-api/blob/main/docs/errors.md#insufficient-funds",
  "title": "Insufficient funds",
  "status": 422,
  "detail": "Account acc_1c66... does not have enough funds",
  "instance": "/v1/transactions",
  "code": "INSUFFICIENT_FUNDS",
  "request_id": "e65780c2-4ce9-4ff7-99d8-41e7a685a6ce",
  "account_id": "acc_1c66...",
  "resulting_balance": "-1500"
}
```

Clients should branch on `code` (stable) rather than on `title` or `detail` (human text that may change).
gRPC returns the same `code` in the `error-code` trailer, plus `error-details` (JSON) when there are extra fields.

| Code | HTTP | gRPC | When |
|---|---|---|---|
| <a id="validation-error"></a>`VALIDATION_ERROR` | 400 | INVALID_ARGUMENT | A field is missing or malformed. `errors[]` lists each field. |
| <a id="invalid-cursor"></a>`INVALID_CURSOR` | 400 | INVALID_ARGUMENT | The `cursor` / `page_token` was not produced by this API. |
| <a id="idempotency-key-required"></a>`IDEMPOTENCY_KEY_REQUIRED` | 400 | INVALID_ARGUMENT | A money movement was sent without `Idempotency-Key`. |
| <a id="idempotency-key-reused"></a>`IDEMPOTENCY_KEY_REUSED` | 422 | INVALID_ARGUMENT | The key was already used with a different body. Use a new key for a new operation. |
| <a id="request-in-progress"></a>`REQUEST_IN_PROGRESS` | 409 | ABORTED | The first request with this key is still running. Retry with backoff. |
| <a id="account-not-found"></a>`ACCOUNT_NOT_FOUND` | 404 | NOT_FOUND | The account id does not exist. |
| <a id="transaction-not-found"></a>`TRANSACTION_NOT_FOUND` | 404 | NOT_FOUND | The transaction id does not exist. |
| <a id="unbalanced-transaction"></a>`UNBALANCED_TRANSACTION` | 422 | INVALID_ARGUMENT | Debits ≠ credits for at least one currency. `totals[]` shows the difference. |
| <a id="currency-mismatch"></a>`CURRENCY_MISMATCH` | 422 | INVALID_ARGUMENT | A posting's currency differs from its account's currency. |
| <a id="insufficient-funds"></a>`INSUFFICIENT_FUNDS` | 422 | FAILED_PRECONDITION | An account that does not allow negative balances would go below zero. |
| <a id="already-reversed"></a>`ALREADY_REVERSED` | 409 | FAILED_PRECONDITION | The transaction already has a reversal. |
| <a id="reversal-not-allowed"></a>`REVERSAL_NOT_ALLOWED` | 409 | FAILED_PRECONDITION | Reversals cannot themselves be reversed; post a new transaction instead. |
| <a id="precondition-required"></a>`PRECONDITION_REQUIRED` | 428 | — | `PATCH` was sent without `If-Match`. |
| <a id="precondition-failed"></a>`PRECONDITION_FAILED` | 412 | FAILED_PRECONDITION | The `If-Match` ETag is stale: someone changed the resource since you read it. |
| <a id="route-not-found"></a>`ROUTE_NOT_FOUND` | 404 | — | Unknown URL. |
| <a id="rate-limited"></a>`RATE_LIMITED` | 429 | — | Too many requests from your IP. See the `retry-after` header. |
| <a id="bad-request"></a>`BAD_REQUEST` | 4xx | — | Malformed JSON, unsupported content type, etc. |
| <a id="internal-error"></a>`INTERNAL_ERROR` | 500 | INTERNAL | Unexpected failure. Details are logged server-side under `request_id`. |
