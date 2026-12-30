import type {
  AvatarAction,
  Direction,
  MinigameId,
  MinigameStatus,
  Position,
  RoomId,
  RoomState,
} from './types.js';

export interface NetworkMessage<TType extends string, TPayload> {
  readonly type: TType;
  readonly payload: TPayload;
  readonly timestamp: string;
  readonly roomId?: RoomId;
}

// Client -> Server payloads
export interface RoomJoinPayload {
  readonly roomId: RoomId;
  readonly username: string;
}

export interface RoomLeavePayload {
  readonly roomId: RoomId;
}

export interface MovePayload {
  readonly x: number;
  readonly y: number;
  readonly direction: Direction;
}

export interface ChatPayload {
  readonly text: string;
}

export interface ActionPayload {
  readonly action: AvatarAction;
}

export interface EmotePayload {
  readonly emote: string;
}

export interface NpcInteractPayload {
  readonly npcId: string;
}

export interface MinigameStartPayload {
  readonly minigameId: MinigameId;
}

export interface MinigameActionPayload {
  readonly minigameId: MinigameId;
  readonly action: string;
  readonly value?: number;
}

export interface MinigameFinishedPayload {
  readonly minigameId: MinigameId;
  readonly score: number;
  readonly status: Extract<MinigameStatus, 'completed' | 'failed'>;
}

// Server -> Client additional payloads
export interface ServerMovePayload extends MovePayload {
  readonly playerId: string;
}

export interface ServerChatPayload extends ChatPayload {
  readonly playerId: string;
  readonly username: string;
}

export interface ServerActionPayload extends ActionPayload {
  readonly playerId: string;
}

export interface ServerEmotePayload extends EmotePayload {
  readonly playerId: string;
}

export interface NpcMovePayload {
  readonly npcId: string;
  readonly position: Position;
  readonly direction: Direction;
}

export interface NpcDialogPayload {
  readonly npcId: string;
  readonly text: string;
  readonly minigameId: MinigameId | null;
}

export interface ServerMinigameStartPayload extends MinigameStartPayload {
  readonly playerId: string;
}

export interface ServerMinigameActionPayload extends MinigameActionPayload {
  readonly playerId: string;
  readonly score: number;
}

export interface ServerMinigameFinishedPayload extends MinigameFinishedPayload {
  readonly playerId: string;
  readonly tokensAwarded: number;
}

export interface ErrorPayload {
  readonly code: string;
  readonly message: string;
}

export interface PongPayload {
  readonly timestamp: string;
}

export type ClientNetworkMessage =
  | NetworkMessage<'room:join', RoomJoinPayload>
  | NetworkMessage<'room:leave', RoomLeavePayload>
  | NetworkMessage<'move', MovePayload>
  | NetworkMessage<'chat', ChatPayload>
  | NetworkMessage<'action', ActionPayload>
  | NetworkMessage<'emote', EmotePayload>
  | NetworkMessage<'npc:interact', NpcInteractPayload>
  | NetworkMessage<'minigame:start', MinigameStartPayload>
  | NetworkMessage<'minigame:action', MinigameActionPayload>
  | NetworkMessage<'minigame:finished', MinigameFinishedPayload>;

export type ServerNetworkMessage =
  | NetworkMessage<'room:state', RoomState>
  | NetworkMessage<'move', ServerMovePayload>
  | NetworkMessage<'chat', ServerChatPayload>
  | NetworkMessage<'action', ServerActionPayload>
  | NetworkMessage<'emote', ServerEmotePayload>
  | NetworkMessage<'npc:move', NpcMovePayload>
  | NetworkMessage<'npc:dialog', NpcDialogPayload>
  | NetworkMessage<'minigame:start', ServerMinigameStartPayload>
  | NetworkMessage<'minigame:action', ServerMinigameActionPayload>
  | NetworkMessage<'minigame:finished', ServerMinigameFinishedPayload>
  | NetworkMessage<'error', ErrorPayload>;

export function createNetworkMessage<TType extends string, TPayload>(
  type: TType,
  payload: TPayload,
  roomId?: RoomId,
): NetworkMessage<TType, TPayload> {
  const baseMessage: NetworkMessage<TType, TPayload> = {
    type,
    payload,
    timestamp: new Date().toISOString(),
  };

  if (roomId !== undefined) {
    return { ...baseMessage, roomId };
  }

  return baseMessage;
}

export interface ClientToServerEvents {
  ping: (ack?: (response: string) => void) => void;
  'room:join': (message: NetworkMessage<'room:join', RoomJoinPayload>) => void;
  'room:leave': (message: NetworkMessage<'room:leave', RoomLeavePayload>) => void;
  move: (message: NetworkMessage<'move', MovePayload>) => void;
  chat: (message: NetworkMessage<'chat', ChatPayload>) => void;
  action: (message: NetworkMessage<'action', ActionPayload>) => void;
  emote: (message: NetworkMessage<'emote', EmotePayload>) => void;
  'npc:interact': (message: NetworkMessage<'npc:interact', NpcInteractPayload>) => void;
  'minigame:start': (message: NetworkMessage<'minigame:start', MinigameStartPayload>) => void;
  'minigame:action': (message: NetworkMessage<'minigame:action', MinigameActionPayload>) => void;
  'minigame:finished': (
    message: NetworkMessage<'minigame:finished', MinigameFinishedPayload>,
  ) => void;
}

export interface ServerToClientEvents {
  pong: (payload: PongPayload) => void;
  'room:state': (message: NetworkMessage<'room:state', RoomState>) => void;
  move: (message: NetworkMessage<'move', ServerMovePayload>) => void;
  chat: (message: NetworkMessage<'chat', ServerChatPayload>) => void;
  action: (message: NetworkMessage<'action', ServerActionPayload>) => void;
  emote: (message: NetworkMessage<'emote', ServerEmotePayload>) => void;
  'npc:move': (message: NetworkMessage<'npc:move', NpcMovePayload>) => void;
  'npc:dialog': (message: NetworkMessage<'npc:dialog', NpcDialogPayload>) => void;
  'minigame:start': (message: NetworkMessage<'minigame:start', ServerMinigameStartPayload>) => void;
  'minigame:action': (
    message: NetworkMessage<'minigame:action', ServerMinigameActionPayload>,
  ) => void;
  'minigame:finished': (
    message: NetworkMessage<'minigame:finished', ServerMinigameFinishedPayload>,
  ) => void;
  error: (message: NetworkMessage<'error', ErrorPayload>) => void;
}
