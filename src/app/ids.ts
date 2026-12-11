import { createHash, randomBytes } from 'node:crypto';

/** Prefixed ids (acc_, txn_, ent_) make logs and support tickets readable at a glance. */
export function newId(prefix: 'acc' | 'txn' | 'ent'): string {
  return `${prefix}_${randomBytes(12).toString('hex')}`;
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .filter((key) => (value as Record<string, unknown>)[key] !== undefined)
        .map((key) => [key, canonicalize((value as Record<string, unknown>)[key])]),
    );
  }
  return value;
}

/** Same payload => same fingerprint, regardless of key order. */
export function fingerprint(payload: unknown): string {
  return createHash('sha256').update(JSON.stringify(canonicalize(payload))).digest('hex');
}
