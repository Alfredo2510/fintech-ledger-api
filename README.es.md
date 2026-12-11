# Fintech Ledger API

**Libro mayor de partida doble para una billetera digital, expuesto por REST (OpenAPI 3.1) y gRPC desde un mismo núcleo.**

> 🇺🇸 [Read in English](README.md)

Proyecto **1 de 11** de mi serie *Fintech Backend*: cada repo practica una habilidad de backend
sobre el mismo dominio (billetera digital / pagos). Este se enfoca en **diseño de APIs**.

## Qué demuestra

| Tema de diseño de APIs | Cómo se resuelve |
|---|---|
| Modelado de recursos | `accounts`, `transactions`, `entries`; las transacciones son inmutables y se corrigen con `/reversals` |
| Dinero sin errores | Enteros en centavos como texto (`"1050"` = $10.50), `bigint` por dentro, moneda en cada movimiento |
| Reintentos seguros | `Idempotency-Key` en todo movimiento de dinero: repetición, cuerpo distinto y petición en curso |
| Errores | RFC 9457 Problem Details con `code` estable y lista `errors[]` por campo |
| Paginación | Cursores opacos (keyset), estables aunque entren registros nuevos |
| Concurrencia | `ETag` / `If-Match` (412, 428) e `If-None-Match` (304) |
| Documentación | OpenAPI 3.1 generado de los mismos esquemas que validan; Swagger UI en `/docs`; CI detecta desfases |
| Entrada estricta | Campos desconocidos se rechazan, no se ignoran |
| gRPC | Contrato `ledger.v1`, tipos TS generados, mapeo de códigos de estado, **server streaming**, reflection |
| Versionado | `/v1` en la ruta y paquete `ledger.v1` |
| Operación | `x-request-id`, rate limiting, health check, apagado ordenado |

## Cómo correrlo

```bash
git clone https://github.com/Alfredo2510/fintech-ledger-api.git
cd fintech-ledger-api
npm install
npm run dev     # REST en :3000 (docs en http://localhost:3000/docs), gRPC en :50051
npm test        # 33 pruebas
```

Ejemplos listos para probar en [`requests.http`](requests.http) (extensión REST Client de VS Code)
y un cliente gRPC de demostración con `npm run grpc:client`.

## Modelo contable en corto

Cada transacción tiene al menos dos movimientos y, **por cada moneda, cargos (debit) = abonos (credit)**.

| Tipo | Aumenta con | Ejemplo |
|---|---|---|
| asset (activo) | cargo | Dinero en nuestra cuenta bancaria |
| liability (pasivo) | abono | Billeteras de clientes (dinero que les debemos) |
| equity (capital) | abono | Capital de los dueños |
| revenue (ingreso) | abono | Comisiones que cobramos |
| expense (gasto) | cargo | Costos del procesador de pagos |

Un depósito de Ana: **cargo** a "Bank cash" (activo sube) y **abono** a "Wallet - Ana" (pasivo sube).

## Decisiones de diseño (ADRs)

- [0001 — Dinero como enteros en centavos](docs/adr/0001-money-as-integer-minor-units.md)
- [0002 — Llaves de idempotencia](docs/adr/0002-idempotency-keys.md)
- [0003 — REST y gRPC sobre un mismo servicio](docs/adr/0003-rest-and-grpc-over-one-service.md)
- [0004 — Transacciones inmutables, cursores y ETags](docs/adr/0004-immutable-transactions-cursors-etags.md)

## Cómo explicarlo en una entrevista

**"¿Por qué no usas `number` / `float` para el dinero?"**
Porque `0.1 + 0.2` no da `0.3` en punto flotante. Guardo centavos como enteros (`bigint`) y los mando
como texto para que ningún cliente (JS, Java, Python) los convierta en flotante.

**"¿Qué pasa si el cliente reintenta un depósito porque se cayó la red?"**
Cada movimiento exige `Idempotency-Key`. Guardo la llave con una huella SHA-256 del cuerpo. Si llega la
misma llave con el mismo cuerpo, devuelvo la transacción original con `Idempotent-Replayed: true`; si llega
con otro cuerpo, respondo 422; si la primera sigue procesándose, 409. Así el reintento nunca cobra doble.

**"¿Cómo evitas que dos retiros simultáneos dejen la billetera en negativo?"**
La validación de saldo y la escritura ocurren en una sección crítica (aquí un mutex; en Postgres sería
`SELECT ... FOR UPDATE` sobre las cuentas dentro de una transacción). Hay una prueba que lanza dos
retiros en paralelo y verifica que solo pasa uno.

**"¿Por qué cursores y no `page=3`?"**
Con `OFFSET`, si entran registros nuevos entre páginas se repiten o se saltan filas, y cada página
profunda es más lenta. Con keyset (`WHERE seq > :cursor`) la paginación es estable y usa el índice.

**"¿Cuándo usarías REST y cuándo gRPC?"**
REST para clientes externos (apps, socios): JSON, fácil de probar, documentado con OpenAPI.
gRPC entre servicios internos: contrato estricto con Protobuf, HTTP/2, menor latencia y streaming.
Aquí los dos llaman al mismo `LedgerService`, así que las reglas y errores son idénticos.

**"¿Cómo versionas sin romper clientes?"**
Cambios aditivos (campos opcionales, endpoints nuevos) no cambian la versión. Un cambio incompatible va
a `/v2` mientras `/v1` sigue vivo. En Protobuf nunca reutilizo números de campo.

**"¿Por qué no se puede borrar una transacción?"**
Un libro contable debe ser auditable. Los errores se corrigen con una reversa que queda ligada a la
original (`reverses` / `reversed_by`), igual que en contabilidad real.

## Limitaciones y siguientes pasos

- El almacenamiento es en memoria para enfocarse en el diseño de la API; la interfaz `LedgerStore` está
  lista para un adaptador de Postgres.
- Sin autenticación a propósito: eso es el siguiente repo, `fintech-auth-service`.

## La serie Fintech Backend

| # | Habilidad | Repo |
|---|---|---|
| 1 | Diseño de APIs (REST / gRPC) | **fintech-ledger-api** (este) |
| 2 | Autenticación y autorización | [fintech-auth-service](https://github.com/Alfredo2510/fintech-auth-service) |
| 3 | Bases de datos | [fintech-transactions-db](https://github.com/Alfredo2510/fintech-transactions-db) |
| 4–11 | Caching, eventos, concurrencia, sistemas distribuidos, seguridad, observabilidad, cloud, IA | próximamente |

## Licencia

MIT
