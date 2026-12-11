import { LedgerError } from '../domain/errors.js';

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export interface PageRequest {
  limit: number;
  cursor?: string | undefined;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

/**
 * Cursors are opaque to clients (base64url JSON). Keyset pagination on a
 * monotonic sequence is stable while new rows are inserted, unlike OFFSET.
 */
export function encodeCursor(seq: number): string {
  return Buffer.from(JSON.stringify({ s: seq })).toString('base64url');
}

export function decodeCursor(cursor: string | undefined): number {
  if (!cursor) return 0;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    if (parsed && typeof parsed === 'object' && 's' in parsed) {
      const seq = (parsed as { s: unknown }).s;
      if (typeof seq === 'number' && Number.isSafeInteger(seq) && seq >= 0) return seq;
    }
  } catch {
    // fall through to the error below
  }
  throw new LedgerError('INVALID_CURSOR', 'The cursor is not valid. Use the next_cursor value from a previous response.');
}

export function clampPageSize(requested: number | undefined): number {
  if (!requested || requested < 1) return DEFAULT_PAGE_SIZE;
  return Math.min(requested, MAX_PAGE_SIZE);
}

/** Expects `limit + 1` rows: the extra row only tells us whether another page exists. */
export function toPage<T extends { seq: number }>(rows: T[], limit: number): Page<T> {
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  return { items, nextCursor: rows.length > limit && last ? encodeCursor(last.seq) : null };
}
