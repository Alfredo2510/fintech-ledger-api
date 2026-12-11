import * as grpc from '@grpc/grpc-js';
import { LedgerError, type ErrorCode } from '../domain/errors.js';

/** Same business errors as REST, mapped to canonical gRPC status codes. */
export const GRPC_STATUS: Record<ErrorCode, grpc.status> = {
  VALIDATION_ERROR: grpc.status.INVALID_ARGUMENT,
  INVALID_CURSOR: grpc.status.INVALID_ARGUMENT,
  IDEMPOTENCY_KEY_REQUIRED: grpc.status.INVALID_ARGUMENT,
  IDEMPOTENCY_KEY_REUSED: grpc.status.INVALID_ARGUMENT,
  UNBALANCED_TRANSACTION: grpc.status.INVALID_ARGUMENT,
  CURRENCY_MISMATCH: grpc.status.INVALID_ARGUMENT,
  ACCOUNT_NOT_FOUND: grpc.status.NOT_FOUND,
  TRANSACTION_NOT_FOUND: grpc.status.NOT_FOUND,
  REQUEST_IN_PROGRESS: grpc.status.ABORTED,
  INSUFFICIENT_FUNDS: grpc.status.FAILED_PRECONDITION,
  ALREADY_REVERSED: grpc.status.FAILED_PRECONDITION,
  REVERSAL_NOT_ALLOWED: grpc.status.FAILED_PRECONDITION,
  PRECONDITION_REQUIRED: grpc.status.FAILED_PRECONDITION,
  PRECONDITION_FAILED: grpc.status.FAILED_PRECONDITION,
};

/** The stable error code travels in the `error-code` trailer so clients can branch on it. */
export function toServiceError(error: unknown): Partial<grpc.ServiceError> {
  const metadata = new grpc.Metadata();
  if (error instanceof LedgerError) {
    metadata.set('error-code', error.code);
    if (Object.keys(error.details).length > 0) metadata.set('error-details', JSON.stringify(error.details));
    return { code: GRPC_STATUS[error.code], details: error.message, metadata };
  }
  metadata.set('error-code', 'INTERNAL_ERROR');
  return { code: grpc.status.INTERNAL, details: 'Internal server error', metadata };
}
