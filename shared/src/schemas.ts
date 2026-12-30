import { z } from 'zod';
import type { ClientNetworkMessage } from './protocol.js';
import { AVATAR_ACTIONS, DIRECTIONS, MINIGAME_IDS, ROOM_IDS } from './types.js';

export const RoomIdSchema = z.enum(ROOM_IDS);
export const DirectionSchema = z.enum(DIRECTIONS);
export const AvatarActionSchema = z.enum(AVATAR_ACTIONS);
export const MinigameIdSchema = z.enum(MINIGAME_IDS);
export const MinigameEndStatusSchema = z.enum(['completed', 'failed']);

const TimestampSchema = z.string().min(1);
const OptionalRoomIdSchema = RoomIdSchema.optional();

export const RoomJoinPayloadSchema = z.object({
  roomId: RoomIdSchema,
  username: z.string().trim().min(1).max(32),
});

export const RoomLeavePayloadSchema = z.object({
  roomId: RoomIdSchema,
});

export const MovePayloadSchema = z.object({
  x: z.number().finite().nonnegative(),
  y: z.number().finite().nonnegative(),
  direction: DirectionSchema,
});

export const ChatPayloadSchema = z.object({
  text: z.string().trim().min(1).max(200),
});

export const ActionPayloadSchema = z.object({
  action: AvatarActionSchema,
});

export const EmotePayloadSchema = z.object({
  emote: z.string().trim().min(1).max(32),
});

export const NpcInteractPayloadSchema = z.object({
  npcId: z.string().trim().min(1).max(64),
});

export const MinigameStartPayloadSchema = z.object({
  minigameId: MinigameIdSchema,
});

export const MinigameActionPayloadSchema = z.object({
  minigameId: MinigameIdSchema,
  action: z.string().trim().min(1).max(64),
  value: z.number().finite().optional(),
});

export const MinigameFinishedPayloadSchema = z.object({
  minigameId: MinigameIdSchema,
  score: z.number().finite().nonnegative(),
  status: MinigameEndStatusSchema,
});

const createMessageSchema = <TType extends string, TPayloadSchema extends z.ZodTypeAny>(
  type: TType,
  payloadSchema: TPayloadSchema,
) =>
  z.object({
    type: z.literal(type),
    payload: payloadSchema,
    timestamp: TimestampSchema,
    roomId: OptionalRoomIdSchema,
  });

export const ClientNetworkMessageSchema = z.discriminatedUnion('type', [
  createMessageSchema('room:join', RoomJoinPayloadSchema),
  createMessageSchema('room:leave', RoomLeavePayloadSchema),
  createMessageSchema('move', MovePayloadSchema),
  createMessageSchema('chat', ChatPayloadSchema),
  createMessageSchema('action', ActionPayloadSchema),
  createMessageSchema('emote', EmotePayloadSchema),
  createMessageSchema('npc:interact', NpcInteractPayloadSchema),
  createMessageSchema('minigame:start', MinigameStartPayloadSchema),
  createMessageSchema('minigame:action', MinigameActionPayloadSchema),
  createMessageSchema('minigame:finished', MinigameFinishedPayloadSchema),
]);

export type ValidationResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: string };

export function parseNetworkMessage<T>(
  schema: z.ZodType<T>,
  input: unknown,
): ValidationResult<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const message = firstIssue
      ? `${firstIssue.path.join('.') || 'message'}: ${firstIssue.message}`
      : 'Invalid network message';
    return { ok: false, error: message };
  }

  return { ok: true, data: result.data };
}

export function parseClientMessage(input: unknown): ValidationResult<ClientNetworkMessage> {
  return parseNetworkMessage<ClientNetworkMessage>(ClientNetworkMessageSchema, input);
}
