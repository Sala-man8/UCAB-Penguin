import { describe, expect, it } from 'vitest';
import {
  createNetworkMessage,
  parseClientMessage,
  parseNetworkMessage,
  ChatPayloadSchema,
  MovePayloadSchema,
} from './index.js';

describe('createNetworkMessage', () => {
  it('creates a typed network message without roomId when omitted', () => {
    const msg = createNetworkMessage('chat', { text: 'Hola UCAB' });

    expect(msg.type).toBe('chat');
    expect(msg.payload).toEqual({ text: 'Hola UCAB' });
    expect(typeof msg.timestamp).toBe('string');
    expect(Number.isNaN(Date.parse(msg.timestamp))).toBe(false);
    expect('roomId' in msg).toBe(false);
  });

  it('includes roomId when provided', () => {
    const msg = createNetworkMessage(
      'move',
      { x: 10, y: 20, direction: 'right' as const },
      'anfiteatro',
    );

    expect(msg.roomId).toBe('anfiteatro');
    expect(msg.payload).toEqual({ x: 10, y: 20, direction: 'right' });
  });
});

describe('parseClientMessage', () => {
  it('accepts valid messages for all core client events', () => {
    const validMessages = [
      createNetworkMessage(
        'room:join',
        { roomId: 'constanza-verolini' as const, username: 'pinguino' },
        'constanza-verolini',
      ),
      createNetworkMessage('room:leave', { roomId: 'anfiteatro' as const }, 'anfiteatro'),
      createNetworkMessage('move', { x: 120, y: 80, direction: 'up' as const }, 'anfiteatro'),
      createNetworkMessage('chat', { text: 'Buenas tardes campus' }, 'constanza-verolini'),
      createNetworkMessage('action', { action: 'dance' as const }, 'anfiteatro'),
      createNetworkMessage('emote', { emote: 'wave-hand' }, 'anfiteatro'),
      createNetworkMessage('npc:interact', { npcId: 'guide-1' }, 'constanza-verolini'),
      createNetworkMessage(
        'minigame:start',
        { minigameId: 'solar-panels' as const },
        'constanza-verolini',
      ),
      createNetworkMessage(
        'minigame:action',
        { minigameId: 'trash-collection' as const, action: 'collect', value: 1 },
        'anfiteatro',
      ),
      createNetworkMessage(
        'minigame:finished',
        { minigameId: 'solar-panels' as const, score: 100, status: 'completed' as const },
        'constanza-verolini',
      ),
    ];

    for (const message of validMessages) {
      const result = parseClientMessage(message);
      expect(result.ok).toBe(true);
    }
  });

  it('rejects empty, whitespace-only, or overly long chat messages', () => {
    const emptyChat = createNetworkMessage('chat', { text: '' });
    const whitespaceChat = createNetworkMessage('chat', { text: '   ' });
    const longChat = createNetworkMessage('chat', { text: 'a'.repeat(201) });

    expect(parseClientMessage(emptyChat).ok).toBe(false);
    expect(parseClientMessage(whitespaceChat).ok).toBe(false);
    expect(parseClientMessage(longChat).ok).toBe(false);
  });

  it('rejects negative, NaN, or infinite coordinates in move messages', () => {
    const negativeX = createNetworkMessage('move', { x: -5, y: 10, direction: 'left' });
    const negativeY = createNetworkMessage('move', { x: 5, y: -1, direction: 'down' });
    const nanCoord = createNetworkMessage('move', { x: Number.NaN, y: 10, direction: 'up' });
    const infCoord = createNetworkMessage('move', {
      x: 10,
      y: Number.POSITIVE_INFINITY,
      direction: 'right',
    });

    expect(parseClientMessage(negativeX).ok).toBe(false);
    expect(parseClientMessage(negativeY).ok).toBe(false);
    expect(parseClientMessage(nanCoord).ok).toBe(false);
    expect(parseClientMessage(infCoord).ok).toBe(false);
  });

  it('rejects invalid room ids and unknown avatar actions', () => {
    const invalidRoom = {
      type: 'room:join',
      payload: { roomId: 'sala-inexistente', username: 'user' },
      timestamp: new Date().toISOString(),
    };
    const invalidAction = {
      type: 'action',
      payload: { action: 'fly' },
      timestamp: new Date().toISOString(),
    };
    const unknownType = {
      type: 'unknown:event',
      payload: {},
      timestamp: new Date().toISOString(),
    };

    expect(parseClientMessage(invalidRoom).ok).toBe(false);
    expect(parseClientMessage(invalidAction).ok).toBe(false);
    expect(parseClientMessage(unknownType).ok).toBe(false);
  });

  it('rejects non-object inputs', () => {
    expect(parseClientMessage(null).ok).toBe(false);
    expect(parseClientMessage('invalid').ok).toBe(false);
    expect(parseClientMessage(42).ok).toBe(false);
  });
});

describe('parseNetworkMessage', () => {
  it('validates payloads generically with a supplied Zod schema', () => {
    const validChat = parseNetworkMessage(ChatPayloadSchema, { text: '  Hola  ' });
    expect(validChat).toEqual({ ok: true, data: { text: 'Hola' } });

    const invalidMove = parseNetworkMessage(MovePayloadSchema, { x: -1, y: 0, direction: 'up' });
    expect(invalidMove.ok).toBe(false);
  });
});
