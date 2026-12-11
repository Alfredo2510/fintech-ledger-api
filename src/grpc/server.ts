import path from 'node:path';
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import { ReflectionService } from '@grpc/reflection';
import { clampPageSize } from '../app/pagination.js';
import type { LedgerService } from '../app/ledger-service.js';
import { toServiceError } from './errors.js';
import type { ProtoGrpcType } from './generated/ledger.js';
import type { LedgerServiceHandlers } from './generated/ledger/v1/LedgerService.js';
import {
  accountToProto,
  accountTypeFromProto,
  directionFromProto,
  entryToProto,
  transactionToProto,
} from './mappers.js';

// Works from both src/grpc (tsx) and dist/grpc (compiled): both are two levels below the repo root.
const PROTO_ROOT = path.resolve(import.meta.dirname, '../../proto');
export const PROTO_FILE = 'ledger/v1/ledger.proto';

export const LOADER_OPTIONS: protoLoader.Options = {
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
  includeDirs: [PROTO_ROOT],
};

export function loadLedgerProto() {
  const packageDefinition = protoLoader.loadSync(PROTO_FILE, LOADER_OPTIONS);
  const proto = grpc.loadPackageDefinition(packageDefinition) as unknown as ProtoGrpcType;
  return { packageDefinition, proto };
}

/** Wraps an async handler: resolves the callback or maps the error to a gRPC status. */
function unary<Req, Res>(handler: (request: Req) => Promise<Res>): grpc.handleUnaryCall<Req, Res> {
  return (call, callback) => {
    handler(call.request).then(
      (response) => callback(null, response),
      (error: unknown) => callback(toServiceError(error)),
    );
  };
}

export function buildGrpcServer(service: LedgerService): grpc.Server {
  const { packageDefinition, proto } = loadLedgerProto();

  const handlers: LedgerServiceHandlers = {
    CreateAccount: unary(async (req) => {
      const { value } = await service.createAccount(
        {
          name: req.name,
          type: accountTypeFromProto(req.type),
          currency: req.currency,
          allowNegativeBalance: req.allowNegativeBalance,
          metadata: req.metadata,
        },
        req.idempotencyKey || undefined,
      );
      return accountToProto(value);
    }),

    GetAccount: unary(async (req) => accountToProto(await service.getAccount(req.id))),

    ListAccounts: unary(async (req) => {
      const page = await service.listAccounts(
        {
          type: req.type === 'ACCOUNT_TYPE_UNSPECIFIED' ? undefined : accountTypeFromProto(req.type),
          currency: req.currency || undefined,
        },
        { limit: clampPageSize(req.pageSize), cursor: req.pageToken || undefined },
      );
      return { accounts: page.items.map(accountToProto), nextPageToken: page.nextCursor ?? '' };
    }),

    PostTransaction: unary(async (req) => {
      const { value, replayed } = await service.postTransaction(
        {
          description: req.description,
          metadata: req.metadata,
          postings: req.postings.map((p, i) => ({
            accountId: p.accountId,
            direction: directionFromProto(p.direction, `postings[${i}].direction`),
            amount: p.amount,
            currency: p.currency,
          })),
        },
        req.idempotencyKey || undefined,
      );
      return { transaction: transactionToProto(value), replayed };
    }),

    GetTransaction: unary(async (req) => transactionToProto(await service.getTransaction(req.id))),

    ReverseTransaction: unary(async (req) => {
      const { value, replayed } = await service.reverseTransaction(
        req.id,
        req.idempotencyKey || undefined,
        req.description || undefined,
      );
      return { transaction: transactionToProto(value), replayed };
    }),

    WatchAccountEntries: (call) => {
      const accountId = call.request.accountId;
      service.getAccount(accountId).then(
        () => {
          const unsubscribe = service.onEntry((entry) => {
            if (entry.accountId === accountId) call.write(entryToProto(entry));
          });
          call.on('cancelled', unsubscribe);
          call.on('close', unsubscribe);
          // Tell the client the subscription is live (useful to avoid races in clients and tests).
          call.sendMetadata(new grpc.Metadata());
        },
        (error: unknown) => call.emit('error', toServiceError(error)),
      );
    },
  };

  const server = new grpc.Server();
  server.addService(proto.ledger.v1.LedgerService.service, handlers);
  // Reflection lets tools like grpcurl and Postman discover the API without the .proto file.
  new ReflectionService(packageDefinition).addToServer(server);
  return server;
}

export function listenGrpc(server: grpc.Server, address: string): Promise<number> {
  return new Promise((resolve, reject) => {
    server.bindAsync(address, grpc.ServerCredentials.createInsecure(), (error, port) => {
      if (error) reject(error);
      else resolve(port);
    });
  });
}
