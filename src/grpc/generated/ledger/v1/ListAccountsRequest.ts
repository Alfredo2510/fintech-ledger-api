// Original file: proto/ledger/v1/ledger.proto

import type { AccountType as _ledger_v1_AccountType, AccountType__Output as _ledger_v1_AccountType__Output } from '../../ledger/v1/AccountType.js';

export interface ListAccountsRequest {
  'pageSize'?: (number);
  'pageToken'?: (string);
  'type'?: (_ledger_v1_AccountType);
  'currency'?: (string);
}

export interface ListAccountsRequest__Output {
  'pageSize': (number);
  'pageToken': (string);
  'type': (_ledger_v1_AccountType__Output);
  'currency': (string);
}
