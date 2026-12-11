/**
 * Business error codes. They are transport-agnostic: the HTTP layer maps them
 * to status codes + RFC 9457 problem details, the gRPC layer to gRPC status codes.
 * See docs/errors.md for the full catalogue.
 */
export const ERROR_CODES = [
  'VALIDATION_ERROR',
  'INVALID_CURSOR',
  'IDEMPOTENCY_KEY_REQUIRED',
  'IDEMPOTENCY_KEY_REUSED',
  'REQUEST_IN_PROGRESS',
  'ACCOUNT_NOT_FOUND',
  'TRANSACTION_NOT_FOUND',
  'UNBALANCED_TRANSACTION',
  'CURRENCY_MISMATCH',
  'INSUFFICIENT_FUNDS',
  'ALREADY_REVERSED',
  'REVERSAL_NOT_ALLOWED',
  'PRECONDITION_REQUIRED',
  'PRECONDITION_FAILED',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export interface FieldError {
  field: string;
  message: string;
}

export class LedgerError extends Error {
  override readonly name = 'LedgerError';

  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly details: Record<string, unknown> = {},
  ) {
    super(message);
  }

  static validation(field: string, message: string): LedgerError {
    return new LedgerError('VALIDATION_ERROR', `${field} ${message}`, {
      errors: [{ field, message } satisfies FieldError],
    });
  }
}
