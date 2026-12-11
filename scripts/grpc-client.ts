// Demo gRPC client: creates two accounts, watches the wallet's entries over a
// server stream, then posts a deposit and prints what the stream receives.
// Run the server first (`npm run dev`), then: npm run grpc:client
import { randomUUID } from 'node:crypto';
import * as grpc from '@grpc/grpc-js';
import { loadLedgerProto } from '../src/grpc/server.js';

const address = process.env.GRPC_ADDRESS ?? 'localhost:50051';
const { proto } = loadLedgerProto();
const client = new proto.ledger.v1.LedgerService(address, grpc.credentials.createInsecure());

function call<Res>(method: string, request: object): Promise<Res> {
  return new Promise((resolve, reject) => {
    const fn = (client as unknown as Record<string, Function>)[method]!.bind(client);
    fn(request, { deadline: Date.now() + 5_000 }, (error: grpc.ServiceError | null, response: Res) =>
      error ? reject(error) : resolve(response),
    );
  });
}

const cash = await call<{ id: string }>('createAccount', { name: 'Bank cash', type: 'ACCOUNT_TYPE_ASSET', currency: 'MXN' });
const wallet = await call<{ id: string }>('createAccount', {
  name: 'Wallet - demo user',
  type: 'ACCOUNT_TYPE_LIABILITY',
  currency: 'MXN',
});
console.log('accounts:', { cash: cash.id, wallet: wallet.id });

const stream = client.watchAccountEntries({ accountId: wallet.id });
stream.on('data', (entry) => {
  console.log('stream entry:', entry);
  stream.cancel();
  client.close();
});
stream.on('error', (error: grpc.ServiceError) => {
  if (error.code !== grpc.status.CANCELLED) console.error(error);
});
await new Promise((resolve) => stream.once('metadata', resolve));

const result = await call('postTransaction', {
  idempotencyKey: randomUUID(),
  description: 'Deposit via SPEI',
  postings: [
    { accountId: cash.id, direction: 'DIRECTION_DEBIT', amount: '150000', currency: 'MXN' },
    { accountId: wallet.id, direction: 'DIRECTION_CREDIT', amount: '150000', currency: 'MXN' },
  ],
});
console.log('posted:', JSON.stringify(result, null, 2));
