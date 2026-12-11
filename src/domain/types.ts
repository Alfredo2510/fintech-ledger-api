export const ACCOUNT_TYPES = ['asset', 'liability', 'equity', 'revenue', 'expense'] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const DIRECTIONS = ['debit', 'credit'] as const;
export type Direction = (typeof DIRECTIONS)[number];

export type Metadata = Record<string, string>;

/**
 * A ledger account. `balance` is stored in integer minor units (centavos)
 * and expressed in the account's normal direction: debits increase asset and
 * expense accounts, credits increase liability, equity and revenue accounts.
 */
export interface Account {
  id: string;
  name: string;
  type: AccountType;
  currency: string;
  balance: bigint;
  allowNegativeBalance: boolean;
  metadata: Metadata;
  /** Incremented on every change. Exposed as the ETag for optimistic concurrency. */
  version: number;
  /** Monotonic sequence used for stable cursor pagination. */
  seq: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Posting {
  accountId: string;
  direction: Direction;
  amount: bigint;
  currency: string;
}

/** An immutable journal entry. Mistakes are fixed with a reversal, never an update. */
export interface Transaction {
  id: string;
  description: string;
  postings: Posting[];
  metadata: Metadata;
  reverses: string | null;
  reversedBy: string | null;
  seq: number;
  createdAt: Date;
}

/** One line of an account's history, produced by a posting. */
export interface Entry {
  id: string;
  transactionId: string;
  accountId: string;
  direction: Direction;
  amount: bigint;
  currency: string;
  balanceAfter: bigint;
  seq: number;
  createdAt: Date;
}
