import { EventEmitter } from 'node:events';
import { LedgerError } from '../domain/errors.js';
import { assertBalanced, balanceDelta, reversePostings, totalsByCurrency } from '../domain/ledger.js';
import { assertCurrency, parseAmount } from '../domain/money.js';
import {
  ACCOUNT_TYPES,
  DIRECTIONS,
  type Account,
  type AccountType,
  type Direction,
  type Entry,
  type Metadata,
  type Posting,
  type Transaction,
} from '../domain/types.js';
import { fingerprint, newId } from './ids.js';
import { Mutex } from './mutex.js';
import { decodeCursor, toPage, type Page, type PageRequest } from './pagination.js';
import type { AccountFilter, IdempotencyRecord, LedgerStore, TransactionFilter } from './store.js';

export const MAX_POSTINGS = 100;

export interface CreateAccountInput {
  name: string;
  type: AccountType;
  currency: string;
  allowNegativeBalance?: boolean | undefined;
  metadata?: Metadata | undefined;
}

export interface UpdateAccountInput {
  name?: string | undefined;
  metadata?: Metadata | undefined;
}

export interface PostingInput {
  accountId: string;
  direction: Direction;
  amount: string;
  currency: string;
}

export interface PostTransactionInput {
  description: string;
  postings: PostingInput[];
  metadata?: Metadata | undefined;
}

export interface Result<T> {
  value: T;
  /** True when the response comes from a previous request with the same Idempotency-Key. */
  replayed: boolean;
}

export interface TrialBalanceRow {
  currency: string;
  debits: bigint;
  credits: bigint;
  balanced: boolean;
}

/**
 * Application service: every use case of the ledger lives here, independent of
 * REST or gRPC. Both transports call the same methods, so business rules,
 * idempotency and error codes behave identically in both APIs.
 */
export class LedgerService {
  private readonly writeLock = new Mutex();
  private readonly events = new EventEmitter();

  constructor(
    private readonly store: LedgerStore,
    private readonly now: () => Date = () => new Date(),
  ) {
    this.events.setMaxListeners(0);
  }

  /** Subscribe to new entries (used by the gRPC server-streaming endpoint). */
  onEntry(listener: (entry: Entry) => void): () => void {
    this.events.on('entry', listener);
    return () => this.events.off('entry', listener);
  }

  // ---------------------------------------------------------------- accounts

  async createAccount(input: CreateAccountInput, idempotencyKey?: string): Promise<Result<Account>> {
    const name = validateName(input.name);
    const currency = assertCurrency(input.currency);
    if (!ACCOUNT_TYPES.includes(input.type)) {
      throw LedgerError.validation('type', `must be one of ${ACCOUNT_TYPES.join(', ')}`);
    }
    return this.idempotent(
      'create_account',
      idempotencyKey,
      input,
      async () => {
        const now = this.now();
        const account: Account = {
          id: newId('acc'),
          name,
          type: input.type,
          currency,
          balance: 0n,
          allowNegativeBalance: input.allowNegativeBalance ?? false,
          metadata: input.metadata ?? {},
          version: 1,
          seq: this.store.nextSeq(),
          createdAt: now,
          updatedAt: now,
        };
        await this.store.insertAccount(account);
        return account;
      },
      (id) => this.getAccount(id),
    );
  }

  async getAccount(id: string): Promise<Account> {
    const account = await this.store.getAccount(id);
    if (!account) throw new LedgerError('ACCOUNT_NOT_FOUND', `Account ${id} does not exist`, { account_id: id });
    return account;
  }

  /** Optimistic concurrency: the caller must prove it saw the latest version. */
  async updateAccount(id: string, patch: UpdateAccountInput, expectedVersion: number): Promise<Account> {
    return this.writeLock.run(async () => {
      const account = await this.getAccount(id);
      if (account.version !== expectedVersion) {
        throw new LedgerError('PRECONDITION_FAILED', `Account ${id} was modified by another request; read it again and retry`, {
          current_version: account.version,
        });
      }
      if (patch.name !== undefined) account.name = validateName(patch.name);
      if (patch.metadata !== undefined) account.metadata = patch.metadata;
      account.version += 1;
      account.updatedAt = this.now();
      await this.store.saveAccount(account);
      return account;
    });
  }

  async listAccounts(filter: AccountFilter, page: PageRequest): Promise<Page<Account>> {
    const rows = await this.store.listAccounts(filter, decodeCursor(page.cursor), page.limit + 1);
    return toPage(rows, page.limit);
  }

  async listAccountEntries(accountId: string, page: PageRequest): Promise<Page<Entry>> {
    await this.getAccount(accountId);
    const rows = await this.store.listEntries(accountId, decodeCursor(page.cursor), page.limit + 1);
    return toPage(rows, page.limit);
  }

  // ------------------------------------------------------------ transactions

  async postTransaction(input: PostTransactionInput, idempotencyKey: string | undefined): Promise<Result<Transaction>> {
    if (!idempotencyKey) {
      throw new LedgerError('IDEMPOTENCY_KEY_REQUIRED', 'Moving money requires an Idempotency-Key so retries cannot post twice');
    }
    const description = validateDescription(input.description);
    const postings = parsePostings(input.postings);
    return this.idempotent(
      'post_transaction',
      idempotencyKey,
      input,
      () => this.writeLock.run(() => this.apply(description, postings, input.metadata ?? {}, null)),
      (id) => this.getTransaction(id),
    );
  }

  async reverseTransaction(id: string, idempotencyKey: string | undefined, description?: string): Promise<Result<Transaction>> {
    if (!idempotencyKey) {
      throw new LedgerError('IDEMPOTENCY_KEY_REQUIRED', 'Reversals require an Idempotency-Key so retries cannot post twice');
    }
    return this.idempotent(
      `reverse_transaction:${id}`,
      idempotencyKey,
      { id, description },
      () =>
        this.writeLock.run(async () => {
          const original = await this.getTransaction(id);
          if (original.reversedBy) {
            throw new LedgerError('ALREADY_REVERSED', `Transaction ${id} was already reversed by ${original.reversedBy}`, {
              reversed_by: original.reversedBy,
            });
          }
          if (original.reverses) {
            throw new LedgerError('REVERSAL_NOT_ALLOWED', `Transaction ${id} is itself a reversal and cannot be reversed`);
          }
          return this.apply(
            validateDescription(description ?? `Reversal of ${id}`),
            reversePostings(original.postings),
            { reversal_of: id },
            original,
          );
        }),
      (txnId) => this.getTransaction(txnId),
    );
  }

  async getTransaction(id: string): Promise<Transaction> {
    const txn = await this.store.getTransaction(id);
    if (!txn) throw new LedgerError('TRANSACTION_NOT_FOUND', `Transaction ${id} does not exist`, { transaction_id: id });
    return txn;
  }

  async listTransactions(filter: TransactionFilter, page: PageRequest): Promise<Page<Transaction>> {
    const rows = await this.store.listTransactions(filter, decodeCursor(page.cursor), page.limit + 1);
    return toPage(rows, page.limit);
  }

  /** Sum of all debits and credits per currency. If the ledger is healthy they are always equal. */
  async trialBalance(): Promise<TrialBalanceRow[]> {
    const entries = await this.store.allEntries();
    return totalsByCurrency(entries).map((t) => ({ ...t, balanced: t.debits === t.credits }));
  }

  // --------------------------------------------------------------- internals

  /** Must run inside writeLock: reads balances, validates, then commits atomically. */
  private async apply(
    description: string,
    postings: Posting[],
    metadata: Metadata,
    reverses: Transaction | null,
  ): Promise<Transaction> {
    const accounts = new Map<string, Account>();
    for (const posting of postings) {
      if (!accounts.has(posting.accountId)) accounts.set(posting.accountId, await this.getAccount(posting.accountId));
      const account = accounts.get(posting.accountId)!;
      if (account.currency !== posting.currency) {
        throw new LedgerError(
          'CURRENCY_MISMATCH',
          `Posting in ${posting.currency} cannot go to account ${account.id}, which is in ${account.currency}`,
          { account_id: account.id, account_currency: account.currency, posting_currency: posting.currency },
        );
      }
    }
    assertBalanced(postings);

    const now = this.now();
    const transactionId = newId('txn');
    const transactionSeq = this.store.nextSeq();
    const entries: Entry[] = postings.map((posting) => {
      const account = accounts.get(posting.accountId)!;
      account.balance += balanceDelta(account.type, posting.direction, posting.amount);
      return {
        id: newId('ent'),
        transactionId,
        accountId: account.id,
        direction: posting.direction,
        amount: posting.amount,
        currency: posting.currency,
        balanceAfter: account.balance,
        seq: this.store.nextSeq(),
        createdAt: now,
      };
    });

    for (const account of accounts.values()) {
      if (!account.allowNegativeBalance && account.balance < 0n) {
        throw new LedgerError('INSUFFICIENT_FUNDS', `Account ${account.id} does not have enough funds`, {
          account_id: account.id,
          resulting_balance: account.balance.toString(),
        });
      }
      account.version += 1;
      account.updatedAt = now;
    }

    const transaction: Transaction = {
      id: transactionId,
      description,
      postings,
      metadata,
      reverses: reverses?.id ?? null,
      reversedBy: null,
      seq: transactionSeq,
      createdAt: now,
    };

    await this.store.commit({
      transaction,
      entries,
      accounts: [...accounts.values()],
      updatedTransactions: reverses ? [{ ...reverses, reversedBy: transactionId }] : [],
    });
    for (const entry of entries) this.events.emit('entry', entry);
    return transaction;
  }

  /**
   * Idempotency-Key handling (IETF draft-ietf-httpapi-idempotency-key-header):
   * - first request: reserve the key, run, store the resulting resource id
   * - same key + same payload: return the stored resource (replayed = true)
   * - same key + different payload: IDEMPOTENCY_KEY_REUSED
   * - same key while the first request is running: REQUEST_IN_PROGRESS
   * Failed requests release the key so the client can fix the problem and retry.
   */
  private async idempotent<T extends { id: string }>(
    scope: string,
    key: string | undefined,
    payload: unknown,
    execute: () => Promise<T>,
    load: (id: string) => Promise<T>,
  ): Promise<Result<T>> {
    if (!key) return { value: await execute(), replayed: false };

    const print = fingerprint(payload);
    const existing = await this.store.getIdempotency(scope, key);
    if (existing) return this.replay(existing, print, load);

    const reserved = await this.store.createIdempotency({
      scope,
      key,
      fingerprint: print,
      status: 'processing',
      resourceId: null,
      createdAt: this.now(),
    });
    if (!reserved) {
      const winner = await this.store.getIdempotency(scope, key);
      if (winner) return this.replay(winner, print, load);
    }

    try {
      const value = await execute();
      await this.store.completeIdempotency(scope, key, value.id);
      return { value, replayed: false };
    } catch (error) {
      await this.store.deleteIdempotency(scope, key);
      throw error;
    }
  }

  private async replay<T>(record: IdempotencyRecord, print: string, load: (id: string) => Promise<T>): Promise<Result<T>> {
    if (record.fingerprint !== print) {
      throw new LedgerError('IDEMPOTENCY_KEY_REUSED', 'This Idempotency-Key was already used with a different request body');
    }
    if (record.status !== 'completed' || !record.resourceId) {
      throw new LedgerError('REQUEST_IN_PROGRESS', 'A request with this Idempotency-Key is still being processed; retry shortly');
    }
    return { value: await load(record.resourceId), replayed: true };
  }
}

function validateName(raw: string): string {
  const name = raw.trim();
  if (name.length < 1 || name.length > 120) throw LedgerError.validation('name', 'must be between 1 and 120 characters');
  return name;
}

function validateDescription(raw: string): string {
  const description = raw.trim();
  if (description.length < 1 || description.length > 500) {
    throw LedgerError.validation('description', 'must be between 1 and 500 characters');
  }
  return description;
}

function parsePostings(inputs: PostingInput[]): Posting[] {
  if (inputs.length < 2 || inputs.length > MAX_POSTINGS) {
    throw LedgerError.validation('postings', `must contain between 2 and ${MAX_POSTINGS} items`);
  }
  return inputs.map((input, i) => {
    if (!DIRECTIONS.includes(input.direction)) {
      throw LedgerError.validation(`postings[${i}].direction`, 'must be "debit" or "credit"');
    }
    if (!input.accountId) throw LedgerError.validation(`postings[${i}].account_id`, 'is required');
    return {
      accountId: input.accountId,
      direction: input.direction,
      amount: parseAmount(input.amount, `postings[${i}].amount`),
      currency: assertCurrency(input.currency, `postings[${i}].currency`),
    };
  });
}
