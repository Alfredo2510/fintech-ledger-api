import type * as grpc from '@grpc/grpc-js';
import type { EnumTypeDefinition, MessageTypeDefinition } from '@grpc/proto-loader';

import type { Timestamp as _google_protobuf_Timestamp, Timestamp__Output as _google_protobuf_Timestamp__Output } from './google/protobuf/Timestamp.js';
import type { Account as _ledger_v1_Account, Account__Output as _ledger_v1_Account__Output } from './ledger/v1/Account.js';
import type { CreateAccountRequest as _ledger_v1_CreateAccountRequest, CreateAccountRequest__Output as _ledger_v1_CreateAccountRequest__Output } from './ledger/v1/CreateAccountRequest.js';
import type { Entry as _ledger_v1_Entry, Entry__Output as _ledger_v1_Entry__Output } from './ledger/v1/Entry.js';
import type { GetAccountRequest as _ledger_v1_GetAccountRequest, GetAccountRequest__Output as _ledger_v1_GetAccountRequest__Output } from './ledger/v1/GetAccountRequest.js';
import type { GetTransactionRequest as _ledger_v1_GetTransactionRequest, GetTransactionRequest__Output as _ledger_v1_GetTransactionRequest__Output } from './ledger/v1/GetTransactionRequest.js';
import type { LedgerServiceClient as _ledger_v1_LedgerServiceClient, LedgerServiceDefinition as _ledger_v1_LedgerServiceDefinition } from './ledger/v1/LedgerService.js';
import type { ListAccountsRequest as _ledger_v1_ListAccountsRequest, ListAccountsRequest__Output as _ledger_v1_ListAccountsRequest__Output } from './ledger/v1/ListAccountsRequest.js';
import type { ListAccountsResponse as _ledger_v1_ListAccountsResponse, ListAccountsResponse__Output as _ledger_v1_ListAccountsResponse__Output } from './ledger/v1/ListAccountsResponse.js';
import type { PostTransactionRequest as _ledger_v1_PostTransactionRequest, PostTransactionRequest__Output as _ledger_v1_PostTransactionRequest__Output } from './ledger/v1/PostTransactionRequest.js';
import type { PostTransactionResponse as _ledger_v1_PostTransactionResponse, PostTransactionResponse__Output as _ledger_v1_PostTransactionResponse__Output } from './ledger/v1/PostTransactionResponse.js';
import type { Posting as _ledger_v1_Posting, Posting__Output as _ledger_v1_Posting__Output } from './ledger/v1/Posting.js';
import type { ReverseTransactionRequest as _ledger_v1_ReverseTransactionRequest, ReverseTransactionRequest__Output as _ledger_v1_ReverseTransactionRequest__Output } from './ledger/v1/ReverseTransactionRequest.js';
import type { Transaction as _ledger_v1_Transaction, Transaction__Output as _ledger_v1_Transaction__Output } from './ledger/v1/Transaction.js';
import type { WatchAccountEntriesRequest as _ledger_v1_WatchAccountEntriesRequest, WatchAccountEntriesRequest__Output as _ledger_v1_WatchAccountEntriesRequest__Output } from './ledger/v1/WatchAccountEntriesRequest.js';

type SubtypeConstructor<Constructor extends new (...args: any) => any, Subtype> = {
  new(...args: ConstructorParameters<Constructor>): Subtype;
};

export interface ProtoGrpcType {
  google: {
    protobuf: {
      Timestamp: MessageTypeDefinition<_google_protobuf_Timestamp, _google_protobuf_Timestamp__Output>
    }
  }
  ledger: {
    v1: {
      Account: MessageTypeDefinition<_ledger_v1_Account, _ledger_v1_Account__Output>
      AccountType: EnumTypeDefinition
      CreateAccountRequest: MessageTypeDefinition<_ledger_v1_CreateAccountRequest, _ledger_v1_CreateAccountRequest__Output>
      Direction: EnumTypeDefinition
      Entry: MessageTypeDefinition<_ledger_v1_Entry, _ledger_v1_Entry__Output>
      GetAccountRequest: MessageTypeDefinition<_ledger_v1_GetAccountRequest, _ledger_v1_GetAccountRequest__Output>
      GetTransactionRequest: MessageTypeDefinition<_ledger_v1_GetTransactionRequest, _ledger_v1_GetTransactionRequest__Output>
      LedgerService: SubtypeConstructor<typeof grpc.Client, _ledger_v1_LedgerServiceClient> & { service: _ledger_v1_LedgerServiceDefinition }
      ListAccountsRequest: MessageTypeDefinition<_ledger_v1_ListAccountsRequest, _ledger_v1_ListAccountsRequest__Output>
      ListAccountsResponse: MessageTypeDefinition<_ledger_v1_ListAccountsResponse, _ledger_v1_ListAccountsResponse__Output>
      PostTransactionRequest: MessageTypeDefinition<_ledger_v1_PostTransactionRequest, _ledger_v1_PostTransactionRequest__Output>
      PostTransactionResponse: MessageTypeDefinition<_ledger_v1_PostTransactionResponse, _ledger_v1_PostTransactionResponse__Output>
      Posting: MessageTypeDefinition<_ledger_v1_Posting, _ledger_v1_Posting__Output>
      ReverseTransactionRequest: MessageTypeDefinition<_ledger_v1_ReverseTransactionRequest, _ledger_v1_ReverseTransactionRequest__Output>
      Transaction: MessageTypeDefinition<_ledger_v1_Transaction, _ledger_v1_Transaction__Output>
      WatchAccountEntriesRequest: MessageTypeDefinition<_ledger_v1_WatchAccountEntriesRequest, _ledger_v1_WatchAccountEntriesRequest__Output>
    }
  }
}

