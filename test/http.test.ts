import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LedgerService } from '../src/app/ledger-service.js';
import { buildHttpServer } from '../src/http/server.js';
import { InMemoryLedgerStore } from '../src/infra/memory-store.js';

type App = Awaited<ReturnType<typeof buildHttpServer>>;

describe('REST API', () => {
  let app: App;

  beforeEach(async () => {
    app = await buildHttpServer(new LedgerService(new InMemoryLedgerStore()), { rateLimitPerMinute: false });
  });
  afterEach(async () => {
    await app.close();
  });

  const createAccount = async (body: Record<string, unknown>) => {
    const res = await app.inject({ method: 'POST', url: '/v1/accounts', payload: body });
    expect(res.statusCode).toBe(201);
    return res.json() as { id: string; balance: string; version: number };
  };

  const postTransaction = (key: string | undefined, payload: unknown) =>
    app.inject({
      method: 'POST',
      url: '/v1/transactions',
      headers: key ? { 'idempotency-key': key } : {},
      payload: payload as Record<string, unknown>,
    });

  const depositBody = (cash: string, wallet: string, amount = '10000') => ({
    description: 'Deposit via SPEI',
    postings: [
      { account_id: cash, direction: 'debit', amount, currency: 'MXN' },
      { account_id: wallet, direction: 'credit', amount, currency: 'MXN' },
    ],
  });

  it('creates an account with Location and ETag headers', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/v1/accounts',
      payload: { name: 'Bank cash', type: 'asset', currency: 'MXN' },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body).toMatchObject({ object: 'account', balance: '0', version: 1, type: 'asset' });
    expect(res.headers.location).toBe(`/v1/accounts/${body.id}`);
    expect(res.headers.etag).toBe('"v1"');
    expect(res.headers['x-request-id']).toBeTruthy();
  });

  it('returns RFC 9457 problem details listing every invalid field', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/v1/accounts',
      payload: { name: '', type: 'piggy-bank', currency: 'pesos', surprise: true },
    });
    expect(res.statusCode).toBe(400);
    expect(res.headers['content-type']).toContain('application/problem+json');
    const problem = res.json();
    expect(problem).toMatchObject({ status: 400, code: 'VALIDATION_ERROR', instance: '/v1/accounts' });
    expect(problem.errors.map((e: { field: string }) => e.field)).toEqual(
      expect.arrayContaining(['body.name', 'body.type', 'body.currency']),
    );
  });

  it('posts a balanced transaction and updates balances', async () => {
    const cash = await createAccount({ name: 'Cash', type: 'asset', currency: 'MXN' });
    const wallet = await createAccount({ name: 'Wallet', type: 'liability', currency: 'MXN' });
    const res = await postTransaction('dep-1', depositBody(cash.id, wallet.id));
    expect(res.statusCode).toBe(201);
    expect(res.json().postings).toHaveLength(2);

    const statement = await app.inject({ method: 'GET', url: `/v1/accounts/${wallet.id}/entries` });
    expect(statement.json().data[0]).toMatchObject({ direction: 'credit', amount: '10000', balance_after: '10000' });
  });

  it('requires Idempotency-Key for money movements', async () => {
    const cash = await createAccount({ name: 'Cash', type: 'asset', currency: 'MXN' });
    const wallet = await createAccount({ name: 'Wallet', type: 'liability', currency: 'MXN' });
    const res = await postTransaction(undefined, depositBody(cash.id, wallet.id));
    expect(res.statusCode).toBe(400);
    expect(res.json().code).toBe('IDEMPOTENCY_KEY_REQUIRED');
  });

  it('replays retries and rejects key reuse with a different body', async () => {
    const cash = await createAccount({ name: 'Cash', type: 'asset', currency: 'MXN' });
    const wallet = await createAccount({ name: 'Wallet', type: 'liability', currency: 'MXN' });

    const first = await postTransaction('dep-1', depositBody(cash.id, wallet.id));
    const retry = await postTransaction('dep-1', depositBody(cash.id, wallet.id));
    expect(retry.statusCode).toBe(201);
    expect(retry.headers['idempotent-replayed']).toBe('true');
    expect(retry.json().id).toBe(first.json().id);

    const reused = await postTransaction('dep-1', depositBody(cash.id, wallet.id, '1'));
    expect(reused.statusCode).toBe(422);
    expect(reused.json().code).toBe('IDEMPOTENCY_KEY_REUSED');

    const account = await app.inject({ method: 'GET', url: `/v1/accounts/${wallet.id}` });
    expect(account.json().balance).toBe('10000');
  });

  it('rejects unbalanced transactions with the per-currency totals', async () => {
    const cash = await createAccount({ name: 'Cash', type: 'asset', currency: 'MXN' });
    const wallet = await createAccount({ name: 'Wallet', type: 'liability', currency: 'MXN' });
    const res = await postTransaction('bad', {
      description: 'Broken',
      postings: [
        { account_id: cash.id, direction: 'debit', amount: '100', currency: 'MXN' },
        { account_id: wallet.id, direction: 'credit', amount: '90', currency: 'MXN' },
      ],
    });
    expect(res.statusCode).toBe(422);
    expect(res.json()).toMatchObject({
      code: 'UNBALANCED_TRANSACTION',
      totals: [{ currency: 'MXN', debits: '100', credits: '90' }],
    });
  });

  it('returns 422 INSUFFICIENT_FUNDS when a wallet would go negative', async () => {
    const cash = await createAccount({ name: 'Cash', type: 'asset', currency: 'MXN' });
    const wallet = await createAccount({ name: 'Wallet', type: 'liability', currency: 'MXN' });
    const res = await postTransaction('wd', {
      description: 'Withdrawal',
      postings: [
        { account_id: wallet.id, direction: 'debit', amount: '100', currency: 'MXN' },
        { account_id: cash.id, direction: 'credit', amount: '100', currency: 'MXN' },
      ],
    });
    expect(res.statusCode).toBe(422);
    expect(res.json().code).toBe('INSUFFICIENT_FUNDS');
  });

  it('supports conditional GET with If-None-Match', async () => {
    const account = await createAccount({ name: 'Cash', type: 'asset', currency: 'MXN' });
    const res = await app.inject({ method: 'GET', url: `/v1/accounts/${account.id}`, headers: { 'if-none-match': '"v1"' } });
    expect(res.statusCode).toBe(304);
    expect(res.body).toBe('');
  });

  it('protects PATCH with If-Match (428 / 412 / 200)', async () => {
    const account = await createAccount({ name: 'Cash', type: 'asset', currency: 'MXN' });
    const url = `/v1/accounts/${account.id}`;

    const missing = await app.inject({ method: 'PATCH', url, payload: { name: 'Renamed' } });
    expect(missing.statusCode).toBe(428);

    const stale = await app.inject({ method: 'PATCH', url, headers: { 'if-match': '"v9"' }, payload: { name: 'Renamed' } });
    expect(stale.statusCode).toBe(412);

    const ok = await app.inject({
      method: 'PATCH',
      url,
      headers: { 'if-match': '"v1"', 'content-type': 'application/merge-patch+json' },
      payload: JSON.stringify({ name: 'Renamed' }),
    });
    expect(ok.statusCode).toBe(200);
    expect(ok.headers.etag).toBe('"v2"');
    expect(ok.json().name).toBe('Renamed');
  });

  it('paginates lists with opaque cursors', async () => {
    for (let i = 0; i < 25; i++) await createAccount({ name: `Wallet ${i}`, type: 'liability', currency: 'MXN' });
    const names: string[] = [];
    let cursor: string | null = null;
    do {
      const query: string = cursor ? `?limit=10&cursor=${cursor}` : '?limit=10';
      const page = (await app.inject({ method: 'GET', url: `/v1/accounts${query}` })).json();
      names.push(...page.data.map((a: { name: string }) => a.name));
      cursor = page.next_cursor;
    } while (cursor);
    expect(names).toHaveLength(25);
    expect(new Set(names).size).toBe(25);

    const bad = await app.inject({ method: 'GET', url: '/v1/accounts?cursor=not-a-cursor' });
    expect(bad.json().code).toBe('INVALID_CURSOR');
  });

  it('reverses a transaction and refuses a second reversal', async () => {
    const cash = await createAccount({ name: 'Cash', type: 'asset', currency: 'MXN' });
    const wallet = await createAccount({ name: 'Wallet', type: 'liability', currency: 'MXN' });
    const txn = (await postTransaction('dep', depositBody(cash.id, wallet.id))).json();

    const reversal = await app.inject({
      method: 'POST',
      url: `/v1/transactions/${txn.id}/reversals`,
      headers: { 'idempotency-key': 'rev-1' },
    });
    expect(reversal.statusCode).toBe(201);
    expect(reversal.json().reverses).toBe(txn.id);

    const again = await app.inject({
      method: 'POST',
      url: `/v1/transactions/${txn.id}/reversals`,
      headers: { 'idempotency-key': 'rev-2' },
      payload: { description: 'Second try' },
    });
    expect(again.statusCode).toBe(409);
    expect(again.json().code).toBe('ALREADY_REVERSED');

    const trial = (await app.inject({ method: 'GET', url: '/v1/reports/trial-balance' })).json();
    expect(trial.currencies[0]).toMatchObject({ currency: 'MXN', total_debits: '20000', total_credits: '20000', balanced: true });
  });

  it('serves an OpenAPI 3.1 document and problem details for unknown routes', async () => {
    const spec = (await app.inject({ method: 'GET', url: '/openapi.json' })).json();
    expect(spec.openapi).toBe('3.1.0');
    expect(Object.keys(spec.paths)).toContain('/v1/transactions/{id}/reversals');

    const notFound = await app.inject({ method: 'GET', url: '/v2/nothing' });
    expect(notFound.statusCode).toBe(404);
    expect(notFound.json().code).toBe('ROUTE_NOT_FOUND');
  });
});
