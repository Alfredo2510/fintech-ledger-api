import { randomUUID } from 'node:crypto';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import Fastify from 'fastify';
import type { LedgerService } from '../app/ledger-service.js';
import { notFoundHandler, problemErrorHandler } from './errors.js';
import { accountRoutes } from './routes/accounts.js';
import { transactionRoutes } from './routes/transactions.js';

export interface HttpServerOptions {
  logger?: boolean;
  /** Requests per minute per IP. `false` disables rate limiting (used in tests). */
  rateLimitPerMinute?: number | false;
}

export async function buildHttpServer(service: LedgerService, options: HttpServerOptions = {}) {
  const app = Fastify({
    logger: options.logger ?? false,
    requestIdHeader: 'x-request-id',
    genReqId: () => randomUUID(),
    ajv: {
      // Reject unknown fields instead of silently dropping them: typos in a payments API should fail loudly.
      customOptions: { removeAdditional: false, coerceTypes: 'array', allErrors: true },
    },
  }).withTypeProvider<TypeBoxTypeProvider>();

  // RFC 7396 JSON Merge Patch for PATCH requests, parsed like regular JSON.
  app.addContentTypeParser('application/merge-patch+json', { parseAs: 'string' }, app.getDefaultJsonParser('error', 'error'));

  await app.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: {
        title: 'Fintech Ledger API',
        version: '1.0.0',
        description:
          'Double-entry ledger for a digital wallet. Amounts are integer minor units sent as strings. ' +
          'Every money movement is idempotent and every error is RFC 9457 Problem Details.',
        license: { name: 'MIT', identifier: 'MIT' },
      },
      servers: [{ url: 'http://localhost:3000', description: 'Local' }],
      tags: [
        { name: 'accounts', description: 'Ledger accounts and their statements' },
        { name: 'transactions', description: 'Balanced, immutable money movements' },
        { name: 'reports', description: 'Ledger-wide reports' },
      ],
    },
  });
  await app.register(swaggerUi, { routePrefix: '/docs' });

  if (options.rateLimitPerMinute !== false) {
    await app.register(rateLimit, { max: options.rateLimitPerMinute ?? 300, timeWindow: '1 minute' });
  }

  app.setErrorHandler(problemErrorHandler);
  app.setNotFoundHandler(notFoundHandler);
  app.addHook('onSend', async (request, reply) => {
    reply.header('x-request-id', request.id);
  });

  app.get('/healthz', { schema: { hide: true } }, async () => ({ status: 'ok' }));
  app.get('/openapi.json', { schema: { hide: true } }, async () => app.swagger());

  await app.register(accountRoutes, { prefix: '/v1', service });
  await app.register(transactionRoutes, { prefix: '/v1', service });

  return app;
}
