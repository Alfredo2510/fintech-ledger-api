import type {
  AccountFilter,
  CommitChanges,
  IdempotencyRecord,
  LedgerStore,
  TransactionFilter,
} from '../app/store.js';
import type { Account, Entry, Transaction } from '../domain/types.js';

/** structuredClone keeps BigInt and Date intact and stops callers mutating stored state. */
const clone = <T>(value: T): T => structuredClone(value);

/**
 * In-memory adapter for the LedgerStore port. Good for local development and
 * fast tests; data is lost on restart. Maps keep insertion order, which here
 * is also `seq` order, so lists are already sorted.
 */
export class InMemoryLedgerStore implements LedgerStore {
  private seq = 0;
  private readonly accounts = new Map<string, Account>();
  private readonly transactions = new Map<string, Transaction>();
  private readonly entries: Entry[] = [];
  private readonly entriesByAccount = new Map<string, Entry[]>();
  private readonly idempotency = new Map<string, IdempotencyRecord>();

  nextSeq(): number {
    this.seq += 1;
    return this.seq;
  }

  async insertAccount(account: Account): Promise<void> {
    if (this.accounts.has(account.id)) throw new Error(`Duplicate account id ${account.id}`);
    this.accounts.set(account.id, clone(account));
  }

  async getAccount(id: string): Promise<Account | undefined> {
    const account = this.accounts.get(id);
    return account && clone(account);
  }

  async saveAccount(account: Account): Promise<void> {
    this.accounts.set(account.id, clone(account));
  }

  async listAccounts(filter: AccountFilter, afterSeq: number, limit: number): Promise<Account[]> {
    const rows: Account[] = [];
    for (const account of this.accounts.values()) {
      if (account.seq <= afterSeq) continue;
      if (filter.type && account.type !== filter.type) continue;
      if (filter.currency && account.currency !== filter.currency) continue;
      rows.push(clone(account));
      if (rows.length >= limit) break;
    }
    return rows;
  }

  async commit(changes: CommitChanges): Promise<void> {
    // Everything below is synchronous, so no other request can observe a half-applied commit.
    for (const account of changes.accounts) this.accounts.set(account.id, clone(account));
    for (const txn of changes.updatedTransactions) this.transactions.set(txn.id, clone(txn));
    this.transactions.set(changes.transaction.id, clone(changes.transaction));
    for (const entry of changes.entries) {
      const stored = clone(entry);
      this.entries.push(stored);
      const list = this.entriesByAccount.get(entry.accountId) ?? [];
      list.push(stored);
      this.entriesByAccount.set(entry.accountId, list);
    }
  }

  async getTransaction(id: string): Promise<Transaction | undefined> {
    const txn = this.transactions.get(id);
    return txn && clone(txn);
  }

  async listTransactions(filter: TransactionFilter, afterSeq: number, limit: number): Promise<Transaction[]> {
    const rows: Transaction[] = [];
    // Iterate in seq order (a reversal re-sets the original key, which keeps its position).
    const ordered = [...this.transactions.values()].sort((a, b) => a.seq - b.seq);
    for (const txn of ordered) {
      if (txn.seq <= afterSeq) continue;
      if (filter.accountId && !txn.postings.some((p) => p.accountId === filter.accountId)) continue;
      rows.push(clone(txn));
      if (rows.length >= limit) break;
    }
    return rows;
  }

  async listEntries(accountId: string, afterSeq: number, limit: number): Promise<Entry[]> {
    const list = this.entriesByAccount.get(accountId) ?? [];
    return list
      .filter((e) => e.seq > afterSeq)
      .slice(0, limit)
      .map(clone);
  }

  async allEntries(): Promise<Entry[]> {
    return this.entries.map(clone);
  }

  async getIdempotency(scope: string, key: string): Promise<IdempotencyRecord | undefined> {
    const record = this.idempotency.get(`${scope}:${key}`);
    return record && clone(record);
  }

  async createIdempotency(record: IdempotencyRecord): Promise<boolean> {
    const id = `${record.scope}:${record.key}`;
    if (this.idempotency.has(id)) return false;
    this.idempotency.set(id, clone(record));
    return true;
  }

  async completeIdempotency(scope: string, key: string, resourceId: string): Promise<void> {
    const record = this.idempotency.get(`${scope}:${key}`);
    if (record) {
      record.status = 'completed';
      record.resourceId = resourceId;
    }
  }

  async deleteIdempotency(scope: string, key: string): Promise<void> {
    this.idempotency.delete(`${scope}:${key}`);
  }
}
