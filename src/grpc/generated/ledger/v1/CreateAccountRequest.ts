// Original file: proto/ledger/v1/ledger.proto

import type { AccountType as _ledger_v1_AccountType, AccountType__Output as _ledger_v1_AccountType__Output } from '../../ledger/v1/AccountType.js';

export interface CreateAccountRequest {
  'idempotencyKey'?: (string);
  'name'?: (string);
  'type'?: (_ledger_v1_AccountType);
  'currency'?: (string);
  'allowNegativeBalance'?: (boolean);
  'metadata'?: ({[key: string]: string});
}

export interface CreateAccountRequest__Output {
  'idempotencyKey': (string);
  'name': (string);
  'type': (_ledger_v1_AccountType__Output);
  'currency': (string);
  'allowNegativeBalance': (boolean);
  'metadata': ({[key: string]: string});
}
