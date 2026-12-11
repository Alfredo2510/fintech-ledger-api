import { LedgerError } from './errors.js';
import type { AccountType, Direction, Posting } from './types.js';

/** Debits increase asset and expense accounts; credits increase the rest. */
export function normalSide(type: AccountType): Direction {
  return type === 'asset' || type === 'expense' ? 'debit' : 'credit';
}

/** How much a posting changes an account balance (positive = balance grows). */
export function balanceDelta(type: AccountType, direction: Direction, amount: bigint): bigint {
  return direction === normalSide(type) ? amount : -amount;
}

export interface CurrencyTotals {
  currency: string;
  debits: bigint;
  credits: bigint;
}

export function totalsByCurrency(postings: Iterable<Pick<Posting, 'direction' | 'amount' | 'currency'>>): CurrencyTotals[] {
  const totals = new Map<string, CurrencyTotals>();
  for (const posting of postings) {
    const row = totals.get(posting.currency) ?? { currency: posting.currency, debits: 0n, credits: 0n };
    if (posting.direction === 'debit') row.debits += posting.amount;
    else row.credits += posting.amount;
    totals.set(posting.currency, row);
  }
  return [...totals.values()].sort((a, b) => a.currency.localeCompare(b.currency));
}

/**
 * The core double-entry rule: for every currency in the transaction,
 * total debits must equal total credits. Money is never created or destroyed.
 */
export function assertBalanced(postings: Posting[]): void {
  const totals = totalsByCurrency(postings);
  const unbalanced = totals.filter((t) => t.debits !== t.credits);
  if (unbalanced.length > 0) {
    throw new LedgerError('UNBALANCED_TRANSACTION', 'Total debits must equal total credits for each currency', {
      totals: unbalanced.map((t) => ({
        currency: t.currency,
        debits: t.debits.toString(),
        credits: t.credits.toString(),
      })),
    });
  }
}

/** A reversal posts the same amounts in the opposite direction. */
export function reversePostings(postings: Posting[]): Posting[] {
  return postings.map((p) => ({ ...p, direction: p.direction === 'debit' ? 'credit' : 'debit' }));
}
