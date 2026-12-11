import { LedgerError } from './errors.js';

/** Largest value that fits in a signed 64-bit integer (Postgres BIGINT, protobuf int64). */
export const MAX_AMOUNT = 9_223_372_036_854_775_807n;

const AMOUNT_PATTERN = /^[1-9][0-9]{0,18}$/;
const CURRENCY_PATTERN = /^[A-Z]{3}$/;

/**
 * Parses a positive amount expressed in minor units, e.g. "1050" = 10.50 MXN.
 * Amounts travel as strings so no client ever has to round a float.
 */
export function parseAmount(raw: string, field = 'amount'): bigint {
  if (!AMOUNT_PATTERN.test(raw)) {
    throw LedgerError.validation(field, 'must be a positive integer in minor units, sent as a string (e.g. "1050")');
  }
  const value = BigInt(raw);
  if (value > MAX_AMOUNT) {
    throw LedgerError.validation(field, `must be at most ${MAX_AMOUNT}`);
  }
  return value;
}

export function assertCurrency(raw: string, field = 'currency'): string {
  if (!CURRENCY_PATTERN.test(raw)) {
    throw LedgerError.validation(field, 'must be a 3-letter ISO 4217 code in upper case (e.g. "MXN")');
  }
  return raw;
}
