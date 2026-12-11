import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { LedgerError, type ErrorCode, type FieldError } from '../domain/errors.js';

const DOCS_URL = 'https://github.com/Alfredo2510/fintech-ledger-api/blob/main/docs/errors.md';

export const HTTP_STATUS: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  INVALID_CURSOR: 400,
  IDEMPOTENCY_KEY_REQUIRED: 400,
  ACCOUNT_NOT_FOUND: 404,
  TRANSACTION_NOT_FOUND: 404,
  REQUEST_IN_PROGRESS: 409,
  ALREADY_REVERSED: 409,
  REVERSAL_NOT_ALLOWED: 409,
  PRECONDITION_FAILED: 412,
  UNBALANCED_TRANSACTION: 422,
  CURRENCY_MISMATCH: 422,
  INSUFFICIENT_FUNDS: 422,
  IDEMPOTENCY_KEY_REUSED: 422,
  PRECONDITION_REQUIRED: 428,
};

const TITLES: Record<string, string> = {
  VALIDATION_ERROR: 'The request is not valid',
  INVALID_CURSOR: 'Invalid pagination cursor',
  IDEMPOTENCY_KEY_REQUIRED: 'Idempotency-Key header is required',
  IDEMPOTENCY_KEY_REUSED: 'Idempotency-Key reused with a different body',
  REQUEST_IN_PROGRESS: 'Request already in progress',
  ACCOUNT_NOT_FOUND: 'Account not found',
  TRANSACTION_NOT_FOUND: 'Transaction not found',
  UNBALANCED_TRANSACTION: 'Transaction is not balanced',
  CURRENCY_MISMATCH: 'Currency does not match the account',
  INSUFFICIENT_FUNDS: 'Insufficient funds',
  ALREADY_REVERSED: 'Transaction already reversed',
  REVERSAL_NOT_ALLOWED: 'Reversal not allowed',
  PRECONDITION_REQUIRED: 'If-Match header is required',
  PRECONDITION_FAILED: 'Resource was modified',
  ROUTE_NOT_FOUND: 'Route not found',
  RATE_LIMITED: 'Too many requests',
  BAD_REQUEST: 'Bad request',
  INTERNAL_ERROR: 'Internal server error',
};

interface Problem {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  code: string;
  request_id: string;
  errors?: FieldError[];
  [extension: string]: unknown;
}

function problem(request: FastifyRequest, status: number, code: string, detail: string, extra: Record<string, unknown> = {}): Problem {
  return {
    type: `${DOCS_URL}#${code.toLowerCase().replaceAll('_', '-')}`,
    title: TITLES[code] ?? 'Error',
    status,
    detail,
    instance: request.url,
    code,
    request_id: request.id,
    ...extra,
  };
}

function fieldName(context: string | undefined, instancePath: string, missing?: unknown): string {
  const path = instancePath.split('/').filter(Boolean);
  if (typeof missing === 'string') path.push(missing);
  return [context ?? 'body', ...path].join('.');
}

/** Every error leaves the API as application/problem+json with a stable `code`. */
export function problemErrorHandler(error: FastifyError, request: FastifyRequest, reply: FastifyReply) {
  let body: Problem;

  if (error instanceof LedgerError) {
    body = problem(request, HTTP_STATUS[error.code], error.code, error.message, error.details);
  } else if (error.validation) {
    const errors = error.validation.map((v) => ({
      field: fieldName(error.validationContext, v.instancePath, v.params?.missingProperty),
      message: v.message ?? 'is invalid',
    }));
    const missingKey = error.validationContext === 'headers' && errors.some((e) => e.field === 'headers.idempotency-key');
    body = missingKey
      ? problem(request, 400, 'IDEMPOTENCY_KEY_REQUIRED', 'Send an Idempotency-Key header (e.g. a UUID) with this request')
      : problem(request, 400, 'VALIDATION_ERROR', 'One or more fields are invalid', { errors });
  } else if (error.statusCode === 429) {
    body = problem(request, 429, 'RATE_LIMITED', error.message || 'Rate limit exceeded, slow down');
  } else if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
    body = problem(request, error.statusCode, 'BAD_REQUEST', error.message);
  } else {
    request.log.error({ err: error }, 'unhandled error');
    body = problem(request, 500, 'INTERNAL_ERROR', 'Something went wrong on our side. Share the request_id with support.');
  }

  return reply.code(body.status).type('application/problem+json').send(body);
}

export function notFoundHandler(request: FastifyRequest, reply: FastifyReply) {
  const body = problem(request, 404, 'ROUTE_NOT_FOUND', `${request.method} ${request.url} does not exist`);
  return reply.code(404).type('application/problem+json').send(body);
}
