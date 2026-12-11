// Original file: proto/ledger/v1/ledger.proto

import type { Posting as _ledger_v1_Posting, Posting__Output as _ledger_v1_Posting__Output } from '../../ledger/v1/Posting.js';

export interface PostTransactionRequest {
  'idempotencyKey'?: (string);
  'description'?: (string);
  'postings'?: (_ledger_v1_Posting)[];
  'metadata'?: ({[key: string]: string});
}

export interface PostTransactionRequest__Output {
  'idempotencyKey': (string);
  'description': (string);
  'postings': (_ledger_v1_Posting__Output)[];
  'metadata': ({[key: string]: string});
}
