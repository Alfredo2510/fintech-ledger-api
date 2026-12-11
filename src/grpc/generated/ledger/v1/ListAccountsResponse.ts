// Original file: proto/ledger/v1/ledger.proto

import type { Account as _ledger_v1_Account, Account__Output as _ledger_v1_Account__Output } from '../../ledger/v1/Account.js';

export interface ListAccountsResponse {
  'accounts'?: (_ledger_v1_Account)[];
  'nextPageToken'?: (string);
}

export interface ListAccountsResponse__Output {
  'accounts': (_ledger_v1_Account__Output)[];
  'nextPageToken': (string);
}
