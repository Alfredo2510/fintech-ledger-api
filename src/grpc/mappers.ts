import { LedgerError } from '../domain/errors.js';
import { ACCOUNT_TYPES, type Account, type AccountType, type Direction, type Entry, type Transaction } from '../domain/types.js';
import type { Account as AccountMsg } from './generated/ledger/v1/Account.js';
import type { AccountType__Output as AccountTypeEnum } from './generated/ledger/v1/AccountType.js';
import type { Direction__Output as DirectionEnum } from './generated/ledger/v1/Direction.js';
import type { Entry as EntryMsg } from './generated/ledger/v1/Entry.js';
import type { Timestamp } from './generated/google/protobuf/Timestamp.js';
import type { Transaction as TransactionMsg } from './generated/ledger/v1/Transaction.js';

export function toTimestamp(date: Date): Timestamp {
  const ms = date.getTime();
  return { seconds: String(Math.floor(ms / 1000)), nanos: (ms % 1000) * 1_000_000 };
}

export const accountTypeToProto = (type: AccountType): AccountTypeEnum =>
  `ACCOUNT_TYPE_${type.toUpperCase()}` as AccountTypeEnum;

export function accountTypeFromProto(value: AccountTypeEnum, field = 'type'): AccountType {
  const type = value.replace('ACCOUNT_TYPE_', '').toLowerCase() as AccountType;
  if (!ACCOUNT_TYPES.includes(type)) throw LedgerError.validation(field, 'must be set to a valid AccountType');
  return type;
}

export const directionToProto = (direction: Direction): DirectionEnum =>
  direction === 'debit' ? 'DIRECTION_DEBIT' : 'DIRECTION_CREDIT';

export function directionFromProto(value: DirectionEnum, field: string): Direction {
  if (value === 'DIRECTION_DEBIT') return 'debit';
  if (value === 'DIRECTION_CREDIT') return 'credit';
  throw LedgerError.validation(field, 'must be DIRECTION_DEBIT or DIRECTION_CREDIT');
}

export const accountToProto = (a: Account): AccountMsg => ({
  id: a.id,
  name: a.name,
  type: accountTypeToProto(a.type),
  currency: a.currency,
  balance: a.balance.toString(),
  allowNegativeBalance: a.allowNegativeBalance,
  metadata: a.metadata,
  version: String(a.version),
  createTime: toTimestamp(a.createdAt),
  updateTime: toTimestamp(a.updatedAt),
});

export const transactionToProto = (t: Transaction): TransactionMsg => ({
  id: t.id,
  description: t.description,
  postings: t.postings.map((p) => ({
    accountId: p.accountId,
    direction: directionToProto(p.direction),
    amount: p.amount.toString(),
    currency: p.currency,
  })),
  metadata: t.metadata,
  reverses: t.reverses ?? '',
  reversedBy: t.reversedBy ?? '',
  createTime: toTimestamp(t.createdAt),
});

export const entryToProto = (e: Entry): EntryMsg => ({
  id: e.id,
  transactionId: e.transactionId,
  accountId: e.accountId,
  direction: directionToProto(e.direction),
  amount: e.amount.toString(),
  currency: e.currency,
  balanceAfter: e.balanceAfter.toString(),
  createTime: toTimestamp(e.createdAt),
});
