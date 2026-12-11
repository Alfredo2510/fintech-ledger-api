// Original file: proto/ledger/v1/ledger.proto

import type { Direction as _ledger_v1_Direction, Direction__Output as _ledger_v1_Direction__Output } from '../../ledger/v1/Direction.js';
import type { Timestamp as _google_protobuf_Timestamp, Timestamp__Output as _google_protobuf_Timestamp__Output } from '../../google/protobuf/Timestamp.js';

export interface Entry {
  'id'?: (string);
  'transactionId'?: (string);
  'accountId'?: (string);
  'direction'?: (_ledger_v1_Direction);
  'amount'?: (string);
  'currency'?: (string);
  'balanceAfter'?: (string);
  'createTime'?: (_google_protobuf_Timestamp | null);
}

export interface Entry__Output {
  'id': (string);
  'transactionId': (string);
  'accountId': (string);
  'direction': (_ledger_v1_Direction__Output);
  'amount': (string);
  'currency': (string);
  'balanceAfter': (string);
  'createTime': (_google_protobuf_Timestamp__Output | null);
}
