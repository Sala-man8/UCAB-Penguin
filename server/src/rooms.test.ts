import { describe, expect, it } from 'vitest';
import { RoomManager } from './rooms.js';

describe('RoomManager', () => {
  it('joins a room, spawns an avatar, and switches rooms cleanly', () => {
    const manager = new RoomManager();

    const first = manager.joinRoom('p1', 'constanza-verolini', 'Ana');
    expect(first.previousRoomId).toBeNull();
    expect(first.roomState.roomId).toBe('constanza-verolini');
    expect(first.roomState.avatars).toHaveLength(1);
    expect(first.roomState.npcs).toHaveLength(1);
    expect(first.avatar.username).toBe('Ana');

    const switched = manager.joinRoom('p1', 'anfiteatro', 'Ana');
    expect(switched.previousRoomId).toBe('constanza-verolini');
    expect(switched.roomState.roomId).toBe('anfiteatro');
    expect(switched.roomState.avatars).toHaveLength(1);
    expect(manager.getRoomState('constanza-verolini').avatars).toHaveLength(0);
  });

  it('updates movement, action, emote, and NPC interaction for players in a room', () => {
    const manager = new RoomManager();
    manager.joinRoom('p1', 'constanza-verolini', 'Luis');

    const moved = manager.moveAvatar('p1', 240, 210, 'right');
    expect(moved?.avatar.position).toEqual({ x: 240, y: 210 });
    expect(moved?.avatar.direction).toBe('right');
    expect(moved?.avatar.action).toBe('walk');

    const acted = manager.setAvatarAction('p1', 'dance');
    expect(acted?.avatar.action).toBe('dance');

    const emoted = manager.setAvatarEmote('p1', '🐧');
    expect(emoted?.avatar.emote).toBe('🐧');

    const dialog = manager.interactWithNpc('p1', 'npc-solar-guide');
    expect(dialog).not.toBeNull();
    expect(dialog?.minigameId).toBe('solar-panels');

    expect(manager.interactWithNpc('p1', 'missing-npc')).toBeNull();
  });

  it('removes the player when leaving a room', () => {
    const manager = new RoomManager();
    manager.joinRoom('p1', 'anfiteatro', 'Carlos');

    const left = manager.leaveRoom('p1');
    expect(left?.roomId).toBe('anfiteatro');
    expect(left?.roomState.avatars).toHaveLength(0);
    expect(manager.getPlayerRoom('p1')).toBeNull();
    expect(manager.leaveRoom('p1')).toBeNull();
  });
});
