import {
  ROOM_IDS,
  type AvatarAction,
  type AvatarState,
  type Direction,
  type MinigameId,
  type NpcDialogPayload,
  type NpcState,
  type RoomId,
  type RoomState,
} from '@ucab-penguin/shared';

interface RoomMetadata {
  readonly name: string;
  readonly minigameId: MinigameId | null;
  readonly npcs: readonly NpcState[];
}

const ROOM_METADATA: Record<RoomId, RoomMetadata> = {
  'constanza-verolini': {
    name: 'Plaza Constanza Verolini',
    minigameId: 'solar-panels',
    npcs: [
      {
        id: 'npc-solar-guide',
        name: 'Guía Solar',
        roomId: 'constanza-verolini',
        role: 'guide',
        position: { x: 160, y: 120 },
        direction: 'down',
        currentDialog: '¡Hola! Ayúdame a revisar los paneles solares del campus para ganar tokens.',
        minigameId: 'solar-panels',
      },
    ],
  },
  anfiteatro: {
    name: 'Anfiteatro UCAB Guayana',
    minigameId: 'trash-collection',
    npcs: [
      {
        id: 'npc-eco-guide',
        name: 'Guía Ambiental',
        roomId: 'anfiteatro',
        role: 'guide',
        position: { x: 480, y: 120 },
        direction: 'down',
        currentDialog:
          '¡Bienvenido al Anfiteatro! Recoge los residuos reciclables para mantener limpio el campus.',
        minigameId: 'trash-collection',
      },
    ],
  },
};

const AVATAR_COLORS = ['#38bdf8', '#4ade80', '#fbbf24', '#f472b6', '#a78bfa', '#fb7185'] as const;
const DEFAULT_SPAWN = { x: 320, y: 180 } as const;

function pickAvatarColor(username: string): string {
  let hash = 0;
  for (let i = 0; i < username.length; i += 1) {
    hash = (hash * 31 + username.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length] ?? '#38bdf8';
}

export interface JoinRoomResult {
  readonly previousRoomId: RoomId | null;
  readonly roomState: RoomState;
  readonly avatar: AvatarState;
}

export interface LeaveRoomResult {
  readonly roomId: RoomId;
  readonly roomState: RoomState;
}

export class RoomManager {
  private readonly rooms = new Map<RoomId, Map<string, AvatarState>>();
  private readonly playerRoom = new Map<string, RoomId>();

  constructor() {
    for (const roomId of ROOM_IDS) {
      this.rooms.set(roomId, new Map<string, AvatarState>());
    }
  }

  getPlayerRoom(playerId: string): RoomId | null {
    return this.playerRoom.get(playerId) ?? null;
  }

  getAvatar(playerId: string): AvatarState | null {
    const roomId = this.playerRoom.get(playerId);
    if (!roomId) {
      return null;
    }
    return this.rooms.get(roomId)?.get(playerId) ?? null;
  }

  getRoomState(roomId: RoomId): RoomState {
    const meta = ROOM_METADATA[roomId];
    const avatarsMap = this.rooms.get(roomId);
    return {
      roomId,
      name: meta.name,
      minigameId: meta.minigameId,
      avatars: avatarsMap ? Array.from(avatarsMap.values()) : [],
      npcs: meta.npcs,
    };
  }

  joinRoom(playerId: string, roomId: RoomId, username: string): JoinRoomResult {
    const previousRoomId = this.playerRoom.get(playerId) ?? null;
    if (previousRoomId && previousRoomId !== roomId) {
      this.rooms.get(previousRoomId)?.delete(playerId);
    }

    const existing = this.rooms.get(roomId)?.get(playerId);
    const avatar: AvatarState = existing
      ? { ...existing, username }
      : {
          id: playerId,
          username,
          roomId,
          position: { ...DEFAULT_SPAWN },
          direction: 'down',
          action: 'idle',
          emote: null,
          appearance: {
            baseColor: pickAvatarColor(username),
            outfitId: null,
            accessoryId: null,
          },
        };

    this.rooms.get(roomId)?.set(playerId, avatar);
    this.playerRoom.set(playerId, roomId);

    return {
      previousRoomId: previousRoomId !== roomId ? previousRoomId : null,
      roomState: this.getRoomState(roomId),
      avatar,
    };
  }

  leaveRoom(playerId: string): LeaveRoomResult | null {
    const roomId = this.playerRoom.get(playerId);
    if (!roomId) {
      return null;
    }

    this.rooms.get(roomId)?.delete(playerId);
    this.playerRoom.delete(playerId);

    return {
      roomId,
      roomState: this.getRoomState(roomId),
    };
  }

  moveAvatar(
    playerId: string,
    x: number,
    y: number,
    direction: Direction,
  ): { readonly roomId: RoomId; readonly avatar: AvatarState } | null {
    const roomId = this.playerRoom.get(playerId);
    const roomAvatars = roomId ? this.rooms.get(roomId) : undefined;
    const current = roomAvatars?.get(playerId);
    if (!roomId || !roomAvatars || !current) {
      return null;
    }

    const updated: AvatarState = {
      ...current,
      position: { x, y },
      direction,
      action: 'walk',
    };
    roomAvatars.set(playerId, updated);
    return { roomId, avatar: updated };
  }

  setAvatarAction(
    playerId: string,
    action: AvatarAction,
  ): { readonly roomId: RoomId; readonly avatar: AvatarState } | null {
    const roomId = this.playerRoom.get(playerId);
    const roomAvatars = roomId ? this.rooms.get(roomId) : undefined;
    const current = roomAvatars?.get(playerId);
    if (!roomId || !roomAvatars || !current) {
      return null;
    }

    const updated: AvatarState = { ...current, action };
    roomAvatars.set(playerId, updated);
    return { roomId, avatar: updated };
  }

  setAvatarEmote(
    playerId: string,
    emote: string,
  ): { readonly roomId: RoomId; readonly avatar: AvatarState } | null {
    const roomId = this.playerRoom.get(playerId);
    const roomAvatars = roomId ? this.rooms.get(roomId) : undefined;
    const current = roomAvatars?.get(playerId);
    if (!roomId || !roomAvatars || !current) {
      return null;
    }

    const updated: AvatarState = { ...current, emote };
    roomAvatars.set(playerId, updated);
    return { roomId, avatar: updated };
  }

  interactWithNpc(playerId: string, npcId: string): NpcDialogPayload | null {
    const roomId = this.playerRoom.get(playerId);
    if (!roomId) {
      return null;
    }

    const npc = ROOM_METADATA[roomId].npcs.find((entry) => entry.id === npcId);
    if (!npc) {
      return null;
    }

    return {
      npcId: npc.id,
      text: npc.currentDialog ?? '¡Hola!',
      minigameId: npc.minigameId,
    };
  }
}
