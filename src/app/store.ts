import type { Account, AccountType, Entry, Transaction } from '../domain/types.js';

export interface AccountFilter {
  type?: AccountType | undefined;
  currency?: string | undefined;
}

export interface TransactionFilter {
  accountId?: string | undefined;
}

export interface IdempotencyRecord {
  scope: string;
  key: string;
  /** SHA-256 of the canonical request body, to detect a key reused with a different payload. */
  fingerprint: string;
  status: 'processing' | 'completed';
  resourceId: string | null;
  createdAt: Date;
}

export interface CommitChanges {
  transaction: Transaction;
  entries: Entry[];
  accounts: Account[];
  updatedTransactions: Transaction[];
}

/**
 * Persistence port. The service only depends on this interface, so the
 * in-memory adapter can be swapped for Postgres without touching the API layers
 * (see the fintech-transactions-db repo for the SQL side of the series).
 *
 * List methods return rows with `seq > afterSeq`, ordered by `seq`.
 */
export interface LedgerStore {
  nextSeq(): number;

  insertAccount(account: Account): Promise<void>;
  getAccount(id: string): Promise<Account | undefined>;
  saveAccount(account: Account): Promise<void>;
  listAccounts(filter: AccountFilter, afterSeq: number, limit: number): Promise<Account[]>;

  /** Must be atomic: either every change is stored or none is. */
  commit(changes: CommitChanges): Promise<void>;
  getTransaction(id: string): Promise<Transaction | undefined>;
  listTransactions(filter: TransactionFilter, afterSeq: number, limit: number): Promise<Transaction[]>;
  listEntries(accountId: string, afterSeq: number, limit: number): Promise<Entry[]>;
  allEntries(): Promise<Entry[]>;

  getIdempotency(scope: string, key: string): Promise<IdempotencyRecord | undefined>;
  /** Returns false when a record for (scope, key) already exists. */
  createIdempotency(record: IdempotencyRecord): Promise<boolean>;
  completeIdempotency(scope: string, key: string, resourceId: string): Promise<void>;
  deleteIdempotency(scope: string, key: string): Promise<void>;
}
