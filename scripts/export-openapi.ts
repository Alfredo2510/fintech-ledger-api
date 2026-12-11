// Writes openapi.json at the repo root so the contract is reviewable in pull requests
// and can feed client generators (openapi-generator, orval, Postman...).
import { writeFile } from 'node:fs/promises';
import { LedgerService } from '../src/app/ledger-service.js';
import { buildHttpServer } from '../src/http/server.js';
import { InMemoryLedgerStore } from '../src/infra/memory-store.js';

const app = await buildHttpServer(new LedgerService(new InMemoryLedgerStore()), { rateLimitPerMinute: false });
await app.ready();
await writeFile('openapi.json', `${JSON.stringify(app.swagger(), null, 2)}\n`);
await app.close();
console.log('openapi.json written');
