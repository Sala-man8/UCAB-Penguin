export const ROOM_IDS = ['constanza-verolini', 'anfiteatro'] as const;

export type RoomId = (typeof ROOM_IDS)[number];

export interface HealthResponse {
  readonly status: 'ok';
  readonly service: string;
  readonly timestamp: string;
  readonly rooms: readonly RoomId[];
}

export type ApiResponse<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: string };

export function isValidRoomId(id: string): id is RoomId {
  return (ROOM_IDS as readonly string[]).includes(id);
}

export const DIRECTIONS = ['up', 'down', 'left', 'right'] as const;
export type Direction = (typeof DIRECTIONS)[number];

export interface Position {
  readonly x: number;
  readonly y: number;
}

export const AVATAR_ACTIONS = ['idle', 'walk', 'dance', 'wave', 'sit'] as const;
export type AvatarAction = (typeof AVATAR_ACTIONS)[number];

export interface AvatarAppearance {
  readonly baseColor: string;
  readonly outfitId: string | null;
  readonly accessoryId: string | null;
}

export interface AvatarState {
  readonly id: string;
  readonly username: string;
  readonly roomId: RoomId;
  readonly position: Position;
  readonly direction: Direction;
  readonly action: AvatarAction;
  readonly emote: string | null;
  readonly appearance: AvatarAppearance;
}

export const INVENTORY_ITEM_CATEGORIES = ['outfit', 'accessory', 'collectible'] as const;
export type InventoryItemCategory = (typeof INVENTORY_ITEM_CATEGORIES)[number];

export interface InventoryItem {
  readonly id: string;
  readonly name: string;
  readonly category: InventoryItemCategory;
  readonly quantity: number;
  readonly equipped: boolean;
}

export interface PlayerInventory {
  readonly tokens: number;
  readonly items: readonly InventoryItem[];
}

export const NPC_ROLES = ['guide', 'dynamic'] as const;
export type NpcRole = (typeof NPC_ROLES)[number];

export const MINIGAME_IDS = ['solar-panels', 'trash-collection'] as const;
export type MinigameId = (typeof MINIGAME_IDS)[number];

export const MINIGAME_REWARD_TOKENS = 5;

export const MINIGAME_STATUSES = ['idle', 'playing', 'completed', 'failed'] as const;
export type MinigameStatus = (typeof MINIGAME_STATUSES)[number];

export interface NpcState {
  readonly id: string;
  readonly name: string;
  readonly roomId: RoomId;
  readonly role: NpcRole;
  readonly position: Position;
  readonly direction: Direction;
  readonly currentDialog: string | null;
  readonly minigameId: MinigameId | null;
}

export interface MinigameStartEvent {
  readonly type: 'minigame:start';
  readonly roomId: RoomId;
  readonly minigameId: MinigameId;
  readonly playerId: string;
}

export interface MinigameActionEvent {
  readonly type: 'minigame:action';
  readonly roomId: RoomId;
  readonly minigameId: MinigameId;
  readonly playerId: string;
  readonly action: string;
  readonly scoreDelta?: number;
}

export interface MinigameFinishedEvent {
  readonly type: 'minigame:finished';
  readonly roomId: RoomId;
  readonly minigameId: MinigameId;
  readonly playerId: string;
  readonly status: Extract<MinigameStatus, 'completed' | 'failed'>;
  readonly score: number;
  readonly tokensAwarded: number;
}

export type MinigameEvent = MinigameStartEvent | MinigameActionEvent | MinigameFinishedEvent;

export interface RoomState {
  readonly roomId: RoomId;
  readonly name: string;
  readonly minigameId: MinigameId | null;
  readonly avatars: readonly AvatarState[];
  readonly npcs: readonly NpcState[];
}
