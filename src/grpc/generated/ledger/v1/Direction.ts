// Original file: proto/ledger/v1/ledger.proto

export const Direction = {
  DIRECTION_UNSPECIFIED: 'DIRECTION_UNSPECIFIED',
  DIRECTION_DEBIT: 'DIRECTION_DEBIT',
  DIRECTION_CREDIT: 'DIRECTION_CREDIT',
} as const;

export type Direction =
  | 'DIRECTION_UNSPECIFIED'
  | 0
  | 'DIRECTION_DEBIT'
  | 1
  | 'DIRECTION_CREDIT'
  | 2

export type Direction__Output = typeof Direction[keyof typeof Direction]
