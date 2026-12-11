import * as grpc from '@grpc/grpc-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LedgerService } from '../src/app/ledger-service.js';
import type { LedgerServiceClient } from '../src/grpc/generated/ledger/v1/LedgerService.js';
import { buildGrpcServer, listenGrpc, loadLedgerProto } from '../src/grpc/server.js';
import { InMemoryLedgerStore } from '../src/infra/memory-store.js';

describe('gRPC API', () => {
  let server: grpc.Server;
  let client: LedgerServiceClient;
  let service: LedgerService;

  /** Promisify a unary call on the generated client. */
  function call<Req, Res>(method: string, request: Req): Promise<Res> {
    return new Promise((resolve, reject) => {
      const fn = (client as unknown as Record<string, Function>)[method]!.bind(client);
      fn(request, (error: grpc.ServiceError | null, response: Res) => (error ? reject(error) : resolve(response)));
    });
  }

  beforeAll(async () => {
    service = new LedgerService(new InMemoryLedgerStore());
    server = buildGrpcServer(service);
    const port = await listenGrpc(server, '127.0.0.1:0');
    const { proto } = loadLedgerProto();
    client = new proto.ledger.v1.LedgerService(`127.0.0.1:${port}`, grpc.credentials.createInsecure());
  });

  afterAll(() => {
    client.close();
    server.forceShutdown();
  });

  const createAccount = (name: string, type: string) =>
    call<object, { id: string; balance: string; type: string }>('createAccount', { name, type, currency: 'MXN' });

  it('creates and fetches accounts with enums and timestamps', async () => {
    const created = await createAccount('Cash', 'ACCOUNT_TYPE_ASSET');
    const fetched = await call<object, { id: string; type: string; createTime: { seconds: string } }>('getAccount', {
      id: created.id,
    });
    expect(fetched.type).toBe('ACCOUNT_TYPE_ASSET');
    expect(Number(fetched.createTime.seconds)).toBeGreaterThan(0);
  });

  it('posts idempotent transactions', async () => {
    const cash = await createAccount('Cash', 'ACCOUNT_TYPE_ASSET');
    const wallet = await createAccount('Wallet', 'ACCOUNT_TYPE_LIABILITY');
    const request = {
      idempotencyKey: 'grpc-dep-1',
      description: 'Deposit',
      postings: [
        { accountId: cash.id, direction: 'DIRECTION_DEBIT', amount: '5000', currency: 'MXN' },
        { accountId: wallet.id, direction: 'DIRECTION_CREDIT', amount: '5000', currency: 'MXN' },
      ],
    };
    const first = await call<object, { transaction: { id: string }; replayed: boolean }>('postTransaction', request);
    const retry = await call<object, { transaction: { id: string }; replayed: boolean }>('postTransaction', request);
    expect(first.replayed).toBe(false);
    expect(retry.replayed).toBe(true);
    expect(retry.transaction.id).toBe(first.transaction.id);
  });

  it('maps business errors to gRPC status codes with an error-code trailer', async () => {
    const error = await call('getAccount', { id: 'acc_missing' }).catch((e: grpc.ServiceError) => e);
    expect((error as grpc.ServiceError).code).toBe(grpc.status.NOT_FOUND);
    expect((error as grpc.ServiceError).metadata.get('error-code')).toEqual(['ACCOUNT_NOT_FOUND']);

    const invalid = await call('createAccount', { name: 'X', currency: 'MXN' }).catch((e: grpc.ServiceError) => e);
    expect((invalid as grpc.ServiceError).code).toBe(grpc.status.INVALID_ARGUMENT);
  });

  it('streams new entries for an account (server streaming)', async () => {
    const cash = await createAccount('Cash', 'ACCOUNT_TYPE_ASSET');
    const wallet = await createAccount('Wallet', 'ACCOUNT_TYPE_LIABILITY');
    const stream = client.watchAccountEntries({ accountId: wallet.id });

    const received = new Promise<{ amount: string; direction: string }>((resolve, reject) => {
      stream.on('data', resolve);
      stream.on('error', reject);
    });
    // Wait until the server confirms the subscription before posting.
    await new Promise<void>((resolve) => stream.once('metadata', () => resolve()));

    await service.postTransaction(
      {
        description: 'Deposit',
        postings: [
          { accountId: cash.id, direction: 'debit', amount: '777', currency: 'MXN' },
          { accountId: wallet.id, direction: 'credit', amount: '777', currency: 'MXN' },
        ],
      },
      'stream-1',
    );

    await expect(received).resolves.toMatchObject({ amount: '777', direction: 'DIRECTION_CREDIT' });
    stream.cancel();
  });

  it('fails the stream with NOT_FOUND for an unknown account', async () => {
    const stream = client.watchAccountEntries({ accountId: 'acc_missing' });
    const error = await new Promise<grpc.ServiceError>((resolve) => stream.on('error', resolve));
    expect(error.code).toBe(grpc.status.NOT_FOUND);
  });
});
