// Original file: proto/ledger/v1/ledger.proto

import type { Posting as _ledger_v1_Posting, Posting__Output as _ledger_v1_Posting__Output } from '../../ledger/v1/Posting.js';
import type { Timestamp as _google_protobuf_Timestamp, Timestamp__Output as _google_protobuf_Timestamp__Output } from '../../google/protobuf/Timestamp.js';

export interface Transaction {
  'id'?: (string);
  'description'?: (string);
  'postings'?: (_ledger_v1_Posting)[];
  'metadata'?: ({[key: string]: string});
  'reverses'?: (string);
  'reversedBy'?: (string);
  'createTime'?: (_google_protobuf_Timestamp | null);
}

export interface Transaction__Output {
  'id': (string);
  'description': (string);
  'postings': (_ledger_v1_Posting__Output)[];
  'metadata': ({[key: string]: string});
  'reverses': (string);
  'reversedBy': (string);
  'createTime': (_google_protobuf_Timestamp__Output | null);
}
