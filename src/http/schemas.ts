import { Type } from 'typebox';
import { ACCOUNT_TYPES, DIRECTIONS } from '../domain/types.js';
import { MAX_PAGE_SIZE } from '../app/pagination.js';

// Shared building blocks -------------------------------------------------------

export const Currency = Type.String({
  pattern: '^[A-Z]{3}$',
  description: 'ISO 4217 currency code',
  examples: ['MXN'],
});

export const Amount = Type.String({
  pattern: '^[1-9][0-9]{0,18}$',
  description: 'Positive amount in minor units, as a string. "1050" = 10.50 MXN. Never a float.',
  examples: ['1050'],
});

export const SignedAmount = Type.String({
  pattern: '^-?[0-9]+$',
  description: 'Signed amount in minor units, as a string',
  examples: ['25000'],
});

export const Metadata = Type.Record(Type.String(), Type.String({ maxLength: 500 }), {
  maxProperties: 20,
  description: 'Up to 20 string key/value pairs for your own references (order id, customer id...)',
  examples: [{ customer_id: 'cus_123' }],
});

export const AccountType = Type.Enum([...ACCOUNT_TYPES], { description: 'Accounting type; decides the normal balance side' });
export const Direction = Type.Enum([...DIRECTIONS]);
export const Timestamp = Type.String({ format: 'date-time' });

export const IdempotencyKey = Type.String({
  minLength: 1,
  maxLength: 255,
  description: 'Unique key per logical operation (a UUID v4 works well). Retrying with the same key never posts twice.',
  examples: ['5f0c2a8e-3c1b-4f53-9a43-2b7c0f9d1e11'],
});

export const IdParams = Type.Object({ id: Type.String({ minLength: 1, maxLength: 64 }) });

export const PageQuery = {
  limit: Type.Optional(Type.Integer({ minimum: 1, maximum: MAX_PAGE_SIZE, default: 20 })),
  cursor: Type.Optional(Type.String({ maxLength: 200, description: 'Opaque cursor from next_cursor' })),
};

// Resources --------------------------------------------------------------------

export const AccountSchema = Type.Object({
  id: Type.String({ examples: ['acc_8f14e45fceea167a5a36dedd'] }),
  object: Type.Literal('account'),
  name: Type.String(),
  type: AccountType,
  currency: Currency,
  balance: SignedAmount,
  allow_negative_balance: Type.Boolean(),
  metadata: Metadata,
  version: Type.Integer({ description: 'Also returned in the ETag header' }),
  created_at: Timestamp,
  updated_at: Timestamp,
});

export const PostingSchema = Type.Object(
  {
    account_id: Type.String({ minLength: 1, maxLength: 64 }),
    direction: Direction,
    amount: Amount,
    currency: Currency,
  },
  { additionalProperties: false },
);

export const TransactionSchema = Type.Object({
  id: Type.String({ examples: ['txn_c9f0f895fb98ab9159f51fd0'] }),
  object: Type.Literal('transaction'),
  description: Type.String(),
  postings: Type.Array(PostingSchema),
  metadata: Metadata,
  reverses: Type.Union([Type.String(), Type.Null()]),
  reversed_by: Type.Union([Type.String(), Type.Null()]),
  created_at: Timestamp,
});

export const EntrySchema = Type.Object({
  id: Type.String(),
  object: Type.Literal('entry'),
  transaction_id: Type.String(),
  account_id: Type.String(),
  direction: Direction,
  amount: Amount,
  currency: Currency,
  balance_after: SignedAmount,
  created_at: Timestamp,
});

export const listOf = <T extends Parameters<typeof Type.Array>[0]>(item: T) =>
  Type.Object({
    object: Type.Literal('list'),
    data: Type.Array(item),
    next_cursor: Type.Union([Type.String(), Type.Null()], { description: 'Pass as ?cursor= to get the next page; null on the last page' }),
  });

// Requests ---------------------------------------------------------------------

export const CreateAccountBody = Type.Object(
  {
    name: Type.String({ minLength: 1, maxLength: 120, examples: ['Wallet - Ana López'] }),
    type: AccountType,
    currency: Currency,
    allow_negative_balance: Type.Optional(Type.Boolean({ default: false })),
    metadata: Type.Optional(Metadata),
  },
  { additionalProperties: false },
);

export const UpdateAccountBody = Type.Object(
  {
    name: Type.Optional(Type.String({ minLength: 1, maxLength: 120 })),
    metadata: Type.Optional(Metadata),
  },
  { additionalProperties: false, minProperties: 1 },
);

export const PostTransactionBody = Type.Object(
  {
    description: Type.String({ minLength: 1, maxLength: 500, examples: ['Deposit via SPEI'] }),
    postings: Type.Array(PostingSchema, { minItems: 2, maxItems: 100 }),
    metadata: Type.Optional(Metadata),
  },
  { additionalProperties: false },
);

export const ReverseTransactionBody = Type.Object(
  { description: Type.Optional(Type.String({ minLength: 1, maxLength: 500 })) },
  { additionalProperties: false },
);

export const TrialBalanceSchema = Type.Object({
  object: Type.Literal('trial_balance'),
  currencies: Type.Array(
    Type.Object({
      currency: Currency,
      total_debits: Type.String(),
      total_credits: Type.String(),
      balanced: Type.Boolean(),
    }),
  ),
});

// Errors (RFC 9457) ------------------------------------------------------------

export const ProblemSchema = Type.Object(
  {
    type: Type.String({ description: 'Link to the documentation of this error' }),
    title: Type.String(),
    status: Type.Integer(),
    detail: Type.String(),
    instance: Type.String(),
    code: Type.String({ description: 'Stable, machine-readable error code' }),
    request_id: Type.String(),
    errors: Type.Optional(Type.Array(Type.Object({ field: Type.String(), message: Type.String() }))),
  },
  { additionalProperties: true },
);

const problemResponse = (description: string) => ({
  description,
  content: { 'application/problem+json': { schema: ProblemSchema } },
});

export const errorResponses = {
  '4xx': problemResponse('Client error (RFC 9457 Problem Details)'),
  '5xx': problemResponse('Server error (RFC 9457 Problem Details)'),
};
