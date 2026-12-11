// Original file: proto/ledger/v1/ledger.proto

import type { Transaction as _ledger_v1_Transaction, Transaction__Output as _ledger_v1_Transaction__Output } from '../../ledger/v1/Transaction.js';

export interface PostTransactionResponse {
  'transaction'?: (_ledger_v1_Transaction | null);
  'replayed'?: (boolean);
}

export interface PostTransactionResponse__Output {
  'transaction': (_ledger_v1_Transaction__Output | null);
  'replayed': (boolean);
}
