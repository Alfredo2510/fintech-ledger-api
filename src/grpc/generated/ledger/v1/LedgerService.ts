// Original file: proto/ledger/v1/ledger.proto

import type * as grpc from '@grpc/grpc-js'
import type { MethodDefinition } from '@grpc/proto-loader'
import type { Account as _ledger_v1_Account, Account__Output as _ledger_v1_Account__Output } from '../../ledger/v1/Account.js';
import type { CreateAccountRequest as _ledger_v1_CreateAccountRequest, CreateAccountRequest__Output as _ledger_v1_CreateAccountRequest__Output } from '../../ledger/v1/CreateAccountRequest.js';
import type { Entry as _ledger_v1_Entry, Entry__Output as _ledger_v1_Entry__Output } from '../../ledger/v1/Entry.js';
import type { GetAccountRequest as _ledger_v1_GetAccountRequest, GetAccountRequest__Output as _ledger_v1_GetAccountRequest__Output } from '../../ledger/v1/GetAccountRequest.js';
import type { GetTransactionRequest as _ledger_v1_GetTransactionRequest, GetTransactionRequest__Output as _ledger_v1_GetTransactionRequest__Output } from '../../ledger/v1/GetTransactionRequest.js';
import type { ListAccountsRequest as _ledger_v1_ListAccountsRequest, ListAccountsRequest__Output as _ledger_v1_ListAccountsRequest__Output } from '../../ledger/v1/ListAccountsRequest.js';
import type { ListAccountsResponse as _ledger_v1_ListAccountsResponse, ListAccountsResponse__Output as _ledger_v1_ListAccountsResponse__Output } from '../../ledger/v1/ListAccountsResponse.js';
import type { PostTransactionRequest as _ledger_v1_PostTransactionRequest, PostTransactionRequest__Output as _ledger_v1_PostTransactionRequest__Output } from '../../ledger/v1/PostTransactionRequest.js';
import type { PostTransactionResponse as _ledger_v1_PostTransactionResponse, PostTransactionResponse__Output as _ledger_v1_PostTransactionResponse__Output } from '../../ledger/v1/PostTransactionResponse.js';
import type { ReverseTransactionRequest as _ledger_v1_ReverseTransactionRequest, ReverseTransactionRequest__Output as _ledger_v1_ReverseTransactionRequest__Output } from '../../ledger/v1/ReverseTransactionRequest.js';
import type { Transaction as _ledger_v1_Transaction, Transaction__Output as _ledger_v1_Transaction__Output } from '../../ledger/v1/Transaction.js';
import type { WatchAccountEntriesRequest as _ledger_v1_WatchAccountEntriesRequest, WatchAccountEntriesRequest__Output as _ledger_v1_WatchAccountEntriesRequest__Output } from '../../ledger/v1/WatchAccountEntriesRequest.js';

export interface LedgerServiceClient extends grpc.Client {
  CreateAccount(argument: _ledger_v1_CreateAccountRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_Account__Output>): grpc.ClientUnaryCall;
  CreateAccount(argument: _ledger_v1_CreateAccountRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_ledger_v1_Account__Output>): grpc.ClientUnaryCall;
  CreateAccount(argument: _ledger_v1_CreateAccountRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_Account__Output>): grpc.ClientUnaryCall;
  CreateAccount(argument: _ledger_v1_CreateAccountRequest, callback: grpc.requestCallback<_ledger_v1_Account__Output>): grpc.ClientUnaryCall;
  createAccount(argument: _ledger_v1_CreateAccountRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_Account__Output>): grpc.ClientUnaryCall;
  createAccount(argument: _ledger_v1_CreateAccountRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_ledger_v1_Account__Output>): grpc.ClientUnaryCall;
  createAccount(argument: _ledger_v1_CreateAccountRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_Account__Output>): grpc.ClientUnaryCall;
  createAccount(argument: _ledger_v1_CreateAccountRequest, callback: grpc.requestCallback<_ledger_v1_Account__Output>): grpc.ClientUnaryCall;
  
  GetAccount(argument: _ledger_v1_GetAccountRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_Account__Output>): grpc.ClientUnaryCall;
  GetAccount(argument: _ledger_v1_GetAccountRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_ledger_v1_Account__Output>): grpc.ClientUnaryCall;
  GetAccount(argument: _ledger_v1_GetAccountRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_Account__Output>): grpc.ClientUnaryCall;
  GetAccount(argument: _ledger_v1_GetAccountRequest, callback: grpc.requestCallback<_ledger_v1_Account__Output>): grpc.ClientUnaryCall;
  getAccount(argument: _ledger_v1_GetAccountRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_Account__Output>): grpc.ClientUnaryCall;
  getAccount(argument: _ledger_v1_GetAccountRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_ledger_v1_Account__Output>): grpc.ClientUnaryCall;
  getAccount(argument: _ledger_v1_GetAccountRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_Account__Output>): grpc.ClientUnaryCall;
  getAccount(argument: _ledger_v1_GetAccountRequest, callback: grpc.requestCallback<_ledger_v1_Account__Output>): grpc.ClientUnaryCall;
  
  GetTransaction(argument: _ledger_v1_GetTransactionRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_Transaction__Output>): grpc.ClientUnaryCall;
  GetTransaction(argument: _ledger_v1_GetTransactionRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_ledger_v1_Transaction__Output>): grpc.ClientUnaryCall;
  GetTransaction(argument: _ledger_v1_GetTransactionRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_Transaction__Output>): grpc.ClientUnaryCall;
  GetTransaction(argument: _ledger_v1_GetTransactionRequest, callback: grpc.requestCallback<_ledger_v1_Transaction__Output>): grpc.ClientUnaryCall;
  getTransaction(argument: _ledger_v1_GetTransactionRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_Transaction__Output>): grpc.ClientUnaryCall;
  getTransaction(argument: _ledger_v1_GetTransactionRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_ledger_v1_Transaction__Output>): grpc.ClientUnaryCall;
  getTransaction(argument: _ledger_v1_GetTransactionRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_Transaction__Output>): grpc.ClientUnaryCall;
  getTransaction(argument: _ledger_v1_GetTransactionRequest, callback: grpc.requestCallback<_ledger_v1_Transaction__Output>): grpc.ClientUnaryCall;
  
  ListAccounts(argument: _ledger_v1_ListAccountsRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_ListAccountsResponse__Output>): grpc.ClientUnaryCall;
  ListAccounts(argument: _ledger_v1_ListAccountsRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_ledger_v1_ListAccountsResponse__Output>): grpc.ClientUnaryCall;
  ListAccounts(argument: _ledger_v1_ListAccountsRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_ListAccountsResponse__Output>): grpc.ClientUnaryCall;
  ListAccounts(argument: _ledger_v1_ListAccountsRequest, callback: grpc.requestCallback<_ledger_v1_ListAccountsResponse__Output>): grpc.ClientUnaryCall;
  listAccounts(argument: _ledger_v1_ListAccountsRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_ListAccountsResponse__Output>): grpc.ClientUnaryCall;
  listAccounts(argument: _ledger_v1_ListAccountsRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_ledger_v1_ListAccountsResponse__Output>): grpc.ClientUnaryCall;
  listAccounts(argument: _ledger_v1_ListAccountsRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_ListAccountsResponse__Output>): grpc.ClientUnaryCall;
  listAccounts(argument: _ledger_v1_ListAccountsRequest, callback: grpc.requestCallback<_ledger_v1_ListAccountsResponse__Output>): grpc.ClientUnaryCall;
  
  PostTransaction(argument: _ledger_v1_PostTransactionRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_PostTransactionResponse__Output>): grpc.ClientUnaryCall;
  PostTransaction(argument: _ledger_v1_PostTransactionRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_ledger_v1_PostTransactionResponse__Output>): grpc.ClientUnaryCall;
  PostTransaction(argument: _ledger_v1_PostTransactionRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_PostTransactionResponse__Output>): grpc.ClientUnaryCall;
  PostTransaction(argument: _ledger_v1_PostTransactionRequest, callback: grpc.requestCallback<_ledger_v1_PostTransactionResponse__Output>): grpc.ClientUnaryCall;
  postTransaction(argument: _ledger_v1_PostTransactionRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_PostTransactionResponse__Output>): grpc.ClientUnaryCall;
  postTransaction(argument: _ledger_v1_PostTransactionRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_ledger_v1_PostTransactionResponse__Output>): grpc.ClientUnaryCall;
  postTransaction(argument: _ledger_v1_PostTransactionRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_PostTransactionResponse__Output>): grpc.ClientUnaryCall;
  postTransaction(argument: _ledger_v1_PostTransactionRequest, callback: grpc.requestCallback<_ledger_v1_PostTransactionResponse__Output>): grpc.ClientUnaryCall;
  
  ReverseTransaction(argument: _ledger_v1_ReverseTransactionRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_PostTransactionResponse__Output>): grpc.ClientUnaryCall;
  ReverseTransaction(argument: _ledger_v1_ReverseTransactionRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_ledger_v1_PostTransactionResponse__Output>): grpc.ClientUnaryCall;
  ReverseTransaction(argument: _ledger_v1_ReverseTransactionRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_PostTransactionResponse__Output>): grpc.ClientUnaryCall;
  ReverseTransaction(argument: _ledger_v1_ReverseTransactionRequest, callback: grpc.requestCallback<_ledger_v1_PostTransactionResponse__Output>): grpc.ClientUnaryCall;
  reverseTransaction(argument: _ledger_v1_ReverseTransactionRequest, metadata: grpc.Metadata, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_PostTransactionResponse__Output>): grpc.ClientUnaryCall;
  reverseTransaction(argument: _ledger_v1_ReverseTransactionRequest, metadata: grpc.Metadata, callback: grpc.requestCallback<_ledger_v1_PostTransactionResponse__Output>): grpc.ClientUnaryCall;
  reverseTransaction(argument: _ledger_v1_ReverseTransactionRequest, options: grpc.CallOptions, callback: grpc.requestCallback<_ledger_v1_PostTransactionResponse__Output>): grpc.ClientUnaryCall;
  reverseTransaction(argument: _ledger_v1_ReverseTransactionRequest, callback: grpc.requestCallback<_ledger_v1_PostTransactionResponse__Output>): grpc.ClientUnaryCall;
  
  WatchAccountEntries(argument: _ledger_v1_WatchAccountEntriesRequest, metadata: grpc.Metadata, options?: grpc.CallOptions): grpc.ClientReadableStream<_ledger_v1_Entry__Output>;
  WatchAccountEntries(argument: _ledger_v1_WatchAccountEntriesRequest, options?: grpc.CallOptions): grpc.ClientReadableStream<_ledger_v1_Entry__Output>;
  watchAccountEntries(argument: _ledger_v1_WatchAccountEntriesRequest, metadata: grpc.Metadata, options?: grpc.CallOptions): grpc.ClientReadableStream<_ledger_v1_Entry__Output>;
  watchAccountEntries(argument: _ledger_v1_WatchAccountEntriesRequest, options?: grpc.CallOptions): grpc.ClientReadableStream<_ledger_v1_Entry__Output>;
  
}

export interface LedgerServiceHandlers extends grpc.UntypedServiceImplementation {
  CreateAccount: grpc.handleUnaryCall<_ledger_v1_CreateAccountRequest__Output, _ledger_v1_Account>;
  
  GetAccount: grpc.handleUnaryCall<_ledger_v1_GetAccountRequest__Output, _ledger_v1_Account>;
  
  GetTransaction: grpc.handleUnaryCall<_ledger_v1_GetTransactionRequest__Output, _ledger_v1_Transaction>;
  
  ListAccounts: grpc.handleUnaryCall<_ledger_v1_ListAccountsRequest__Output, _ledger_v1_ListAccountsResponse>;
  
  PostTransaction: grpc.handleUnaryCall<_ledger_v1_PostTransactionRequest__Output, _ledger_v1_PostTransactionResponse>;
  
  ReverseTransaction: grpc.handleUnaryCall<_ledger_v1_ReverseTransactionRequest__Output, _ledger_v1_PostTransactionResponse>;
  
  WatchAccountEntries: grpc.handleServerStreamingCall<_ledger_v1_WatchAccountEntriesRequest__Output, _ledger_v1_Entry>;
  
}

export interface LedgerServiceDefinition extends grpc.ServiceDefinition {
  CreateAccount: MethodDefinition<_ledger_v1_CreateAccountRequest, _ledger_v1_Account, _ledger_v1_CreateAccountRequest__Output, _ledger_v1_Account__Output>
  GetAccount: MethodDefinition<_ledger_v1_GetAccountRequest, _ledger_v1_Account, _ledger_v1_GetAccountRequest__Output, _ledger_v1_Account__Output>
  GetTransaction: MethodDefinition<_ledger_v1_GetTransactionRequest, _ledger_v1_Transaction, _ledger_v1_GetTransactionRequest__Output, _ledger_v1_Transaction__Output>
  ListAccounts: MethodDefinition<_ledger_v1_ListAccountsRequest, _ledger_v1_ListAccountsResponse, _ledger_v1_ListAccountsRequest__Output, _ledger_v1_ListAccountsResponse__Output>
  PostTransaction: MethodDefinition<_ledger_v1_PostTransactionRequest, _ledger_v1_PostTransactionResponse, _ledger_v1_PostTransactionRequest__Output, _ledger_v1_PostTransactionResponse__Output>
  ReverseTransaction: MethodDefinition<_ledger_v1_ReverseTransactionRequest, _ledger_v1_PostTransactionResponse, _ledger_v1_ReverseTransactionRequest__Output, _ledger_v1_PostTransactionResponse__Output>
  WatchAccountEntries: MethodDefinition<_ledger_v1_WatchAccountEntriesRequest, _ledger_v1_Entry, _ledger_v1_WatchAccountEntriesRequest__Output, _ledger_v1_Entry__Output>
}
