import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { Type } from 'typebox';
import type { LedgerService } from '../../app/ledger-service.js';
import { LedgerError } from '../../domain/errors.js';
import { etagMatches, etagOf, toAccountDto, toEntryDto, toListDto, versionFromEtag } from '../dto.js';
import {
  AccountSchema,
  AccountType,
  CreateAccountBody,
  Currency,
  EntrySchema,
  IdParams,
  IdempotencyKey,
  PageQuery,
  UpdateAccountBody,
  errorResponses,
  listOf,
} from '../schemas.js';

export const accountRoutes: FastifyPluginAsyncTypebox<{ service: LedgerService }> = async (app, { service }) => {
  app.post(
    '/accounts',
    {
      schema: {
        tags: ['accounts'],
        operationId: 'createAccount',
        summary: 'Create an account',
        description: 'Idempotency-Key is optional here and recommended for retries.',
        headers: Type.Object({ 'idempotency-key': Type.Optional(IdempotencyKey) }),
        body: CreateAccountBody,
        response: { 201: AccountSchema, ...errorResponses },
      },
    },
    async (request, reply) => {
      const { value, replayed } = await service.createAccount(
        {
          name: request.body.name,
          type: request.body.type,
          currency: request.body.currency,
          allowNegativeBalance: request.body.allow_negative_balance,
          metadata: request.body.metadata,
        },
        request.headers['idempotency-key'],
      );
      if (replayed) reply.header('idempotent-replayed', 'true');
      return reply
        .code(201)
        .header('location', `/v1/accounts/${value.id}`)
        .header('etag', etagOf(value))
        .send(toAccountDto(value));
    },
  );

  app.get(
    '/accounts',
    {
      schema: {
        tags: ['accounts'],
        operationId: 'listAccounts',
        summary: 'List accounts (cursor pagination)',
        querystring: Type.Object({ ...PageQuery, type: Type.Optional(AccountType), currency: Type.Optional(Currency) }),
        response: { 200: listOf(AccountSchema), ...errorResponses },
      },
    },
    async (request) => {
      const { limit = 20, cursor, type, currency } = request.query;
      const page = await service.listAccounts({ type, currency }, { limit, cursor });
      return toListDto(page, toAccountDto);
    },
  );

  app.get(
    '/accounts/:id',
    {
      schema: {
        tags: ['accounts'],
        operationId: 'getAccount',
        summary: 'Get an account',
        description: 'Returns an ETag. Send it back in If-None-Match to get 304 when nothing changed.',
        params: IdParams,
        headers: Type.Object({ 'if-none-match': Type.Optional(Type.String()) }),
        response: { 200: AccountSchema, 304: Type.Null({ description: 'Not modified' }), ...errorResponses },
      },
    },
    async (request, reply) => {
      const account = await service.getAccount(request.params.id);
      const etag = etagOf(account);
      reply.header('etag', etag);
      if (etagMatches(request.headers['if-none-match'], etag)) return reply.code(304).send(null);
      return toAccountDto(account);
    },
  );

  app.patch(
    '/accounts/:id',
    {
      schema: {
        tags: ['accounts'],
        operationId: 'updateAccount',
        summary: 'Update name or metadata (optimistic concurrency)',
        description:
          'Requires If-Match with the ETag you last read. If someone else changed the account in between you get 412 instead of silently overwriting their change.',
        params: IdParams,
        headers: Type.Object({ 'if-match': Type.Optional(Type.String({ examples: ['"v3"'] })) }),
        body: UpdateAccountBody,
        response: { 200: AccountSchema, ...errorResponses },
      },
    },
    async (request, reply) => {
      const ifMatch = request.headers['if-match'];
      if (!ifMatch) {
        throw new LedgerError('PRECONDITION_REQUIRED', 'Send If-Match with the ETag from your last GET of this account');
      }
      const version = versionFromEtag(ifMatch);
      if (version === null) throw new LedgerError('PRECONDITION_FAILED', `If-Match ${ifMatch} does not match the current ETag`);
      const account = await service.updateAccount(request.params.id, request.body, version);
      return reply.header('etag', etagOf(account)).send(toAccountDto(account));
    },
  );

  app.get(
    '/accounts/:id/entries',
    {
      schema: {
        tags: ['accounts'],
        operationId: 'listAccountEntries',
        summary: "List an account's entries (its statement)",
        params: IdParams,
        querystring: Type.Object(PageQuery),
        response: { 200: listOf(EntrySchema), ...errorResponses },
      },
    },
    async (request) => {
      const { limit = 20, cursor } = request.query;
      const page = await service.listAccountEntries(request.params.id, { limit, cursor });
      return toListDto(page, toEntryDto);
    },
  );
};
