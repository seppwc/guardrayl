export {
  createRpcClient,
  RpcResponseError,
  type RpcApi,
  type RpcApiDescription,
  type RpcCallOptions,
  type RpcClient,
  type RpcClientOptions,
  type RpcFailure,
  type RpcOperationTypes,
  type RpcOutcome,
} from "./rpc-client";
export {
  createRoomClient,
  type RoomCalls,
  type RoomClient,
  type RoomClientOptions,
  type RoomWatches,
  type TooManyWatches,
} from "./room/room-client";
export { RoomDisconnectedError, type RoomStatus } from "./room/room-connection";
