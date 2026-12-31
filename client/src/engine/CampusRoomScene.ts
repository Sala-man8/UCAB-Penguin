import type { AvatarAction, Direction, RoomId, RoomState } from '@ucab-penguin/shared';
import type { Scene, SceneContext } from './SceneManager';

export interface ChatBubbleEntry {
  readonly playerId: string;
  readonly text: string;
  readonly timestamp: number;
}

export interface CampusSceneSnapshot {
  readonly activeRoom: RoomId;
  readonly roomState: RoomState | null;
  readonly playerId: string | null;
  readonly chatLog: readonly ChatBubbleEntry[];
}

function drawPenguin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  direction: Direction,
  label: string,
  isSelf: boolean,
  action: AvatarAction,
  emote: string | null,
  chatText: string | null,
  nowMs: number,
): void {
  const bobOffset = action === 'dance' ? Math.sin(nowMs / 120) * 4 : 0;
  const drawY = y + bobOffset;

  ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x, y + 18, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, drawY, 16, 0, Math.PI * 2);
  ctx.fill();

  if (isSelf) {
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(x, drawY + 3, 9, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const eyeDx = direction === 'left' ? -3 : direction === 'right' ? 3 : 0;
  const eyeDy = direction === 'up' ? -7 : direction === 'down' ? -3 : -5;
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(x - 4 + eyeDx, drawY + eyeDy, 2, 0, Math.PI * 2);
  ctx.arc(x + 4 + eyeDx, drawY + eyeDy, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(x - 3 + eyeDx, drawY + eyeDy + 3);
  ctx.lineTo(x + 3 + eyeDx, drawY + eyeDy + 3);
  ctx.lineTo(x + eyeDx, drawY + eyeDy + 7);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, drawY + 32);

  if (action !== 'idle' && action !== 'walk') {
    ctx.fillStyle = '#93c5fd';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`[${action}]`, x, drawY + 45);
  }

  if (emote) {
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(emote, x + 18, drawY - 16);
  }

  if (chatText) {
    const truncated = chatText.length > 28 ? `${chatText.slice(0, 27)}…` : chatText;
    ctx.font = '12px system-ui, sans-serif';
    const textWidth = ctx.measureText(truncated).width;
    const boxW = textWidth + 14;
    const boxX = x - boxW / 2;
    const boxY = drawY - 46;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.fillRect(boxX, boxY, boxW, 22);
    ctx.strokeRect(boxX, boxY, boxW, 22);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(truncated, x, boxY + 15);
  }
}

/**
 * Renders the active UCAB Guayana campus room with Y-sorted NPCs and player avatars.
 */
export class CampusRoomScene implements Scene {
  readonly id = 'campus-room';
  private snapshot: CampusSceneSnapshot = {
    activeRoom: 'constanza-verolini',
    roomState: null,
    playerId: null,
    chatLog: [],
  };

  setSnapshot(snapshot: CampusSceneSnapshot): void {
    this.snapshot = snapshot;
  }

  render({ ctx, width, height, nowMs }: SceneContext): void {
    const { activeRoom, roomState, playerId, chatLog } = this.snapshot;
    const isPlaza = activeRoom === 'constanza-verolini';

    ctx.fillStyle = isPlaza ? '#0f172a' : '#111827';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = isPlaza ? '#1e3a8a' : '#1e293b';
    ctx.fillRect(24, 24, width - 48, height - 48);
    ctx.strokeStyle = isPlaza ? '#38bdf8' : '#a78bfa';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, width - 48, height - 48);

    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(roomState?.name ?? 'Conéctate a una sala para explorar', 36, 48);

    const nowWall = Date.now();
    const renderables: Array<{ readonly y: number; readonly draw: () => void }> = [];

    for (const npc of roomState?.npcs ?? []) {
      renderables.push({
        y: npc.position.y,
        draw: () =>
          drawPenguin(
            ctx,
            npc.position.x,
            npc.position.y,
            '#eab308',
            npc.direction,
            `${npc.name} (NPC)`,
            false,
            'idle',
            '💬',
            null,
            nowMs,
          ),
      });
    }

    for (const avatar of roomState?.avatars ?? []) {
      const recentChat = [...chatLog]
        .reverse()
        .find((c) => c.playerId === avatar.id && nowWall - c.timestamp < 5000);

      renderables.push({
        y: avatar.position.y,
        draw: () =>
          drawPenguin(
            ctx,
            avatar.position.x,
            avatar.position.y,
            avatar.appearance.baseColor,
            avatar.direction,
            avatar.username,
            avatar.id === playerId,
            avatar.action,
            avatar.emote,
            recentChat?.text ?? null,
            nowMs,
          ),
      });
    }

    renderables.sort((a, b) => a.y - b.y);
    for (const item of renderables) {
      item.draw();
    }
  }
}
