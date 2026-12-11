import type { Account, Entry, Transaction } from '../domain/types.js';
import type { TrialBalanceRow } from '../app/ledger-service.js';
import type { Page } from '../app/pagination.js';

// Domain objects use camelCase + bigint; the public JSON contract uses snake_case + strings.

export const toAccountDto = (a: Account) => ({
  id: a.id,
  object: 'account' as const,
  name: a.name,
  type: a.type,
  currency: a.currency,
  balance: a.balance.toString(),
  allow_negative_balance: a.allowNegativeBalance,
  metadata: a.metadata,
  version: a.version,
  created_at: a.createdAt.toISOString(),
  updated_at: a.updatedAt.toISOString(),
});

export const toTransactionDto = (t: Transaction) => ({
  id: t.id,
  object: 'transaction' as const,
  description: t.description,
  postings: t.postings.map((p) => ({
    account_id: p.accountId,
    direction: p.direction,
    amount: p.amount.toString(),
    currency: p.currency,
  })),
  metadata: t.metadata,
  reverses: t.reverses,
  reversed_by: t.reversedBy,
  created_at: t.createdAt.toISOString(),
});

export const toEntryDto = (e: Entry) => ({
  id: e.id,
  object: 'entry' as const,
  transaction_id: e.transactionId,
  account_id: e.accountId,
  direction: e.direction,
  amount: e.amount.toString(),
  currency: e.currency,
  balance_after: e.balanceAfter.toString(),
  created_at: e.createdAt.toISOString(),
});

export const toListDto = <T, D>(page: Page<T>, map: (item: T) => D) => ({
  object: 'list' as const,
  data: page.items.map(map),
  next_cursor: page.nextCursor,
});

export const toTrialBalanceDto = (rows: TrialBalanceRow[]) => ({
  object: 'trial_balance' as const,
  currencies: rows.map((r) => ({
    currency: r.currency,
    total_debits: r.debits.toString(),
    total_credits: r.credits.toString(),
    balanced: r.balanced,
  })),
});

/** Strong ETag derived from the resource version. */
export const etagOf = (account: Account) => `"v${account.version}"`;

/** Parses `"v3"` (or `W/"v3"`) into 3. Returns null for anything else. */
export function versionFromEtag(header: string): number | null {
  const match = /^(?:W\/)?"v(\d+)"$/.exec(header.trim());
  return match ? Number(match[1]) : null;
}

/** If-None-Match may hold a list of ETags or `*`. */
export function etagMatches(header: string | undefined, etag: string): boolean {
  if (!header) return false;
  return header.split(',').some((candidate) => {
    const value = candidate.trim();
    return value === '*' || value === etag || value === `W/${etag}`;
  });
}
