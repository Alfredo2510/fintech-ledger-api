import { LedgerService } from './app/ledger-service.js';
import { buildGrpcServer, listenGrpc } from './grpc/server.js';
import { buildHttpServer } from './http/server.js';
import { InMemoryLedgerStore } from './infra/memory-store.js';

const HTTP_PORT = Number(process.env.PORT ?? 3000);
const GRPC_PORT = Number(process.env.GRPC_PORT ?? 50051);
const HOST = process.env.HOST ?? '0.0.0.0';

const service = new LedgerService(new InMemoryLedgerStore());

const http = await buildHttpServer(service, { logger: true });
await http.listen({ port: HTTP_PORT, host: HOST });

const grpcServer = buildGrpcServer(service);
const grpcPort = await listenGrpc(grpcServer, `${HOST}:${GRPC_PORT}`);
http.log.info(`REST on http://localhost:${HTTP_PORT} (docs at /docs) | gRPC on localhost:${grpcPort}`);

let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  http.log.info({ signal }, 'shutting down');
  grpcServer.tryShutdown(() => undefined);
  await http.close();
  process.exit(0);
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
