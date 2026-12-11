import { describe, expect, it, beforeEach } from 'vitest';
import { LedgerService } from '../src/app/ledger-service.js';
import { LedgerError } from '../src/domain/errors.js';
import { assertBalanced, balanceDelta, normalSide } from '../src/domain/ledger.js';
import { parseAmount } from '../src/domain/money.js';
import { InMemoryLedgerStore } from '../src/infra/memory-store.js';

async function expectCode(promise: Promise<unknown>, code: string) {
  await expect(promise).rejects.toSatisfy((e: unknown) => e instanceof LedgerError && e.code === code);
}

describe('domain rules', () => {
  it('parses amounts as integer minor units and rejects floats or zero', () => {
    expect(parseAmount('1050')).toBe(1050n);
    for (const bad of ['10.50', '0', '-5', '1e3', '', ' 10', '99999999999999999999']) {
      expect(() => parseAmount(bad)).toThrow(LedgerError);
    }
  });

  it('knows which side increases each account type', () => {
    expect(normalSide('asset')).toBe('debit');
    expect(normalSide('expense')).toBe('debit');
    expect(normalSide('liability')).toBe('credit');
    expect(balanceDelta('liability', 'debit', 100n)).toBe(-100n);
  });

  it('rejects transactions where debits and credits differ', () => {
    expect(() =>
      assertBalanced([
        { accountId: 'a', direction: 'debit', amount: 100n, currency: 'MXN' },
        { accountId: 'b', direction: 'credit', amount: 99n, currency: 'MXN' },
      ]),
    ).toThrow(/debits must equal/);
  });

  it('balances each currency independently (FX transactions)', () => {
    expect(() =>
      assertBalanced([
        { accountId: 'a', direction: 'debit', amount: 100n, currency: 'USD' },
        { accountId: 'b', direction: 'credit', amount: 100n, currency: 'USD' },
        { accountId: 'c', direction: 'debit', amount: 1800n, currency: 'MXN' },
        { accountId: 'd', direction: 'credit', amount: 1800n, currency: 'MXN' },
      ]),
    ).not.toThrow();
  });
});

describe('LedgerService', () => {
  let service: LedgerService;
  let cash: string;
  let wallet: string;
  let fees: string;

  const deposit = (amount: string, key: string) =>
    service.postTransaction(
      {
        description: 'Deposit',
        postings: [
          { accountId: cash, direction: 'debit', amount, currency: 'MXN' },
          { accountId: wallet, direction: 'credit', amount, currency: 'MXN' },
        ],
      },
      key,
    );

  beforeEach(async () => {
    service = new LedgerService(new InMemoryLedgerStore());
    cash = (await service.createAccount({ name: 'Bank cash', type: 'asset', currency: 'MXN' })).value.id;
    wallet = (await service.createAccount({ name: 'Wallet Ana', type: 'liability', currency: 'MXN' })).value.id;
    fees = (await service.createAccount({ name: 'Fee revenue', type: 'revenue', currency: 'MXN' })).value.id;
  });

  it('moves money and keeps balances in the normal direction', async () => {
    await deposit('10000', 'dep-1');
    await service.postTransaction(
      {
        description: 'Transfer fee',
        postings: [
          { accountId: wallet, direction: 'debit', amount: '500', currency: 'MXN' },
          { accountId: fees, direction: 'credit', amount: '500', currency: 'MXN' },
        ],
      },
      'fee-1',
    );
    expect((await service.getAccount(cash)).balance).toBe(10000n);
    expect((await service.getAccount(wallet)).balance).toBe(9500n);
    expect((await service.getAccount(fees)).balance).toBe(500n);
  });

  it('never lets a wallet go negative and leaves balances untouched on failure', async () => {
    await deposit('1000', 'dep-1');
    await expectCode(
      service.postTransaction(
        {
          description: 'Withdrawal',
          postings: [
            { accountId: wallet, direction: 'debit', amount: '1001', currency: 'MXN' },
            { accountId: cash, direction: 'credit', amount: '1001', currency: 'MXN' },
          ],
        },
        'wd-1',
      ),
      'INSUFFICIENT_FUNDS',
    );
    expect((await service.getAccount(wallet)).balance).toBe(1000n);
    expect((await service.getAccount(cash)).balance).toBe(1000n);
  });

  it('rejects a posting whose currency differs from the account', async () => {
    await expectCode(
      service.postTransaction(
        {
          description: 'Wrong currency',
          postings: [
            { accountId: cash, direction: 'debit', amount: '100', currency: 'USD' },
            { accountId: wallet, direction: 'credit', amount: '100', currency: 'USD' },
          ],
        },
        'k',
      ),
      'CURRENCY_MISMATCH',
    );
  });

  it('requires an idempotency key to move money', async () => {
    await expectCode(deposit('100', ''), 'IDEMPOTENCY_KEY_REQUIRED');
  });

  it('replays a retried request instead of posting twice', async () => {
    const first = await deposit('2500', 'same-key');
    const retry = await deposit('2500', 'same-key');
    expect(retry.replayed).toBe(true);
    expect(retry.value.id).toBe(first.value.id);
    expect((await service.getAccount(wallet)).balance).toBe(2500n);
  });

  it('rejects a key reused with a different payload', async () => {
    await deposit('2500', 'same-key');
    await expectCode(deposit('9999', 'same-key'), 'IDEMPOTENCY_KEY_REUSED');
  });

  it('handles concurrent retries with the same key exactly once', async () => {
    const results = await Promise.allSettled([deposit('700', 'race'), deposit('700', 'race'), deposit('700', 'race')]);
    const posted = results.filter((r) => r.status === 'fulfilled' && !r.value.replayed);
    expect(posted).toHaveLength(1);
    expect((await service.getAccount(wallet)).balance).toBe(700n);
  });

  it('serializes concurrent spends so the balance check cannot be raced', async () => {
    await deposit('1000', 'dep');
    const spend = (key: string) =>
      service.postTransaction(
        {
          description: 'Spend',
          postings: [
            { accountId: wallet, direction: 'debit', amount: '600', currency: 'MXN' },
            { accountId: cash, direction: 'credit', amount: '600', currency: 'MXN' },
          ],
        },
        key,
      );
    const results = await Promise.allSettled([spend('s1'), spend('s2')]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect((await service.getAccount(wallet)).balance).toBe(400n);
  });

  it('reverses a transaction once, and only once', async () => {
    const { value: txn } = await deposit('3000', 'dep');
    const { value: reversal } = await service.reverseTransaction(txn.id, 'rev-1');
    expect(reversal.reverses).toBe(txn.id);
    expect((await service.getTransaction(txn.id)).reversedBy).toBe(reversal.id);
    expect((await service.getAccount(wallet)).balance).toBe(0n);
    await expectCode(service.reverseTransaction(txn.id, 'rev-2'), 'ALREADY_REVERSED');
    await expectCode(service.reverseTransaction(reversal.id, 'rev-3'), 'REVERSAL_NOT_ALLOWED');
  });

  it('keeps the trial balance balanced', async () => {
    await deposit('3000', 'a');
    await deposit('1234', 'b');
    const [row] = await service.trialBalance();
    expect(row).toMatchObject({ currency: 'MXN', debits: 4234n, credits: 4234n, balanced: true });
  });

  it('paginates with stable cursors', async () => {
    for (let i = 0; i < 5; i++) await service.createAccount({ name: `A${i}`, type: 'asset', currency: 'USD' });
    const first = await service.listAccounts({ currency: 'USD' }, { limit: 2 });
    const second = await service.listAccounts({ currency: 'USD' }, { limit: 2, cursor: first.nextCursor! });
    const third = await service.listAccounts({ currency: 'USD' }, { limit: 2, cursor: second.nextCursor! });
    expect([...first.items, ...second.items, ...third.items].map((a) => a.name)).toEqual(['A0', 'A1', 'A2', 'A3', 'A4']);
    expect(third.nextCursor).toBeNull();
    await expectCode(service.listAccounts({}, { limit: 2, cursor: 'garbage' }), 'INVALID_CURSOR');
  });

  it('uses optimistic concurrency for updates', async () => {
    const account = await service.getAccount(wallet);
    const updated = await service.updateAccount(wallet, { name: 'Wallet Ana L.' }, account.version);
    expect(updated.version).toBe(account.version + 1);
    await expectCode(service.updateAccount(wallet, { name: 'stale' }, account.version), 'PRECONDITION_FAILED');
  });
});
