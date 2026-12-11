// Original file: proto/ledger/v1/ledger.proto

import type { AccountType as _ledger_v1_AccountType, AccountType__Output as _ledger_v1_AccountType__Output } from '../../ledger/v1/AccountType.js';
import type { Timestamp as _google_protobuf_Timestamp, Timestamp__Output as _google_protobuf_Timestamp__Output } from '../../google/protobuf/Timestamp.js';
import type { Long } from '@grpc/proto-loader';

export interface Account {
  'id'?: (string);
  'name'?: (string);
  'type'?: (_ledger_v1_AccountType);
  'currency'?: (string);
  'balance'?: (string);
  'allowNegativeBalance'?: (boolean);
  'metadata'?: ({[key: string]: string});
  'version'?: (number | string | Long);
  'createTime'?: (_google_protobuf_Timestamp | null);
  'updateTime'?: (_google_protobuf_Timestamp | null);
}

export interface Account__Output {
  'id': (string);
  'name': (string);
  'type': (_ledger_v1_AccountType__Output);
  'currency': (string);
  'balance': (string);
  'allowNegativeBalance': (boolean);
  'metadata': ({[key: string]: string});
  'version': (string);
  'createTime': (_google_protobuf_Timestamp__Output | null);
  'updateTime': (_google_protobuf_Timestamp__Output | null);
}
