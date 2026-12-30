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
