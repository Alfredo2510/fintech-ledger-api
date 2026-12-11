import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { Type } from 'typebox';
import type { LedgerService } from '../../app/ledger-service.js';
import { toListDto, toTransactionDto, toTrialBalanceDto } from '../dto.js';
import {
  IdParams,
  IdempotencyKey,
  PageQuery,
  PostTransactionBody,
  ReverseTransactionBody,
  TransactionSchema,
  TrialBalanceSchema,
  errorResponses,
  listOf,
} from '../schemas.js';

const requiredIdempotencyKey = Type.Object({ 'idempotency-key': IdempotencyKey });

export const transactionRoutes: FastifyPluginAsyncTypebox<{ service: LedgerService }> = async (app, { service }) => {
  app.post(
    '/transactions',
    {
      schema: {
        tags: ['transactions'],
        operationId: 'postTransaction',
        summary: 'Post a balanced transaction',
        description:
          'All postings are applied atomically. For each currency, debits must equal credits. ' +
          'Retrying with the same Idempotency-Key returns the original transaction with header Idempotent-Replayed: true.',
        headers: requiredIdempotencyKey,
        body: PostTransactionBody,
        response: { 201: TransactionSchema, ...errorResponses },
      },
    },
    async (request, reply) => {
      const { value, replayed } = await service.postTransaction(
        {
          description: request.body.description,
          metadata: request.body.metadata,
          postings: request.body.postings.map((p) => ({
            accountId: p.account_id,
            direction: p.direction,
            amount: p.amount,
            currency: p.currency,
          })),
        },
        request.headers['idempotency-key'],
      );
      if (replayed) reply.header('idempotent-replayed', 'true');
      return reply.code(201).header('location', `/v1/transactions/${value.id}`).send(toTransactionDto(value));
    },
  );

  app.get(
    '/transactions',
    {
      schema: {
        tags: ['transactions'],
        operationId: 'listTransactions',
        summary: 'List transactions (cursor pagination)',
        querystring: Type.Object({ ...PageQuery, account_id: Type.Optional(Type.String({ maxLength: 64 })) }),
        response: { 200: listOf(TransactionSchema), ...errorResponses },
      },
    },
    async (request) => {
      const { limit = 20, cursor, account_id } = request.query;
      const page = await service.listTransactions({ accountId: account_id }, { limit, cursor });
      return toListDto(page, toTransactionDto);
    },
  );

  app.get(
    '/transactions/:id',
    {
      schema: {
        tags: ['transactions'],
        operationId: 'getTransaction',
        summary: 'Get a transaction',
        params: IdParams,
        response: { 200: TransactionSchema, ...errorResponses },
      },
    },
    async (request) => toTransactionDto(await service.getTransaction(request.params.id)),
  );

  app.post(
    '/transactions/:id/reversals',
    {
      schema: {
        tags: ['transactions'],
        operationId: 'reverseTransaction',
        summary: 'Reverse a transaction',
        description:
          'Transactions are immutable (there is no PUT or DELETE). To undo one, post a reversal: same amounts, opposite directions.',
        params: IdParams,
        headers: requiredIdempotencyKey,
        body: ReverseTransactionBody,
        response: { 201: TransactionSchema, ...errorResponses },
      },
      // The body is optional: treat "no body" as an empty object before validation runs.
      preValidation: async (request) => {
        if (request.body === undefined || request.body === null) request.body = {};
      },
    },
    async (request, reply) => {
      const { value, replayed } = await service.reverseTransaction(
        request.params.id,
        request.headers['idempotency-key'],
        request.body.description,
      );
      if (replayed) reply.header('idempotent-replayed', 'true');
      return reply.code(201).header('location', `/v1/transactions/${value.id}`).send(toTransactionDto(value));
    },
  );

  app.get(
    '/reports/trial-balance',
    {
      schema: {
        tags: ['reports'],
        operationId: 'getTrialBalance',
        summary: 'Trial balance: total debits vs credits per currency',
        response: { 200: TrialBalanceSchema, ...errorResponses },
      },
    },
    async () => toTrialBalanceDto(await service.trialBalance()),
  );
};
