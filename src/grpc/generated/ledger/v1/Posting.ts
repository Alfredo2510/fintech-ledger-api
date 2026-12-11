// Original file: proto/ledger/v1/ledger.proto

import type { Direction as _ledger_v1_Direction, Direction__Output as _ledger_v1_Direction__Output } from '../../ledger/v1/Direction.js';

export interface Posting {
  'accountId'?: (string);
  'direction'?: (_ledger_v1_Direction);
  'amount'?: (string);
  'currency'?: (string);
}

export interface Posting__Output {
  'accountId': (string);
  'direction': (_ledger_v1_Direction__Output);
  'amount': (string);
  'currency': (string);
}
