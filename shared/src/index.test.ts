import { describe, expect, it } from 'vitest';
import { isValidRoomId, ROOM_IDS } from './index.js';

describe('isValidRoomId', () => {
  it('returns true for every official room id', () => {
    for (const roomId of ROOM_IDS) {
      expect(isValidRoomId(roomId)).toBe(true);
    }
  });

  it('returns false for unknown or malformed room ids', () => {
    expect(isValidRoomId('')).toBe(false);
    expect(isValidRoomId('CONSTANZA-VEROLINI')).toBe(false);
    expect(isValidRoomId('biblioteca')).toBe(false);
    expect(isValidRoomId('anfiteatro ')).toBe(false);
  });
});
