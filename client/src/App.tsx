import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { io, type Socket } from 'socket.io-client';
import {
  ROOM_IDS,
  createNetworkMessage,
  type AvatarAction,
  type ClientToServerEvents,
  type Direction,
  type HealthResponse,
  type NpcDialogPayload,
  type RoomId,
  type RoomState,
  type ServerToClientEvents,
} from '@ucab-penguin/shared';
import { CampusRoomScene, Renderer2D } from './engine';

const SERVER_URL = import.meta.env.VITE_SERVER_URL ?? 'http://localhost:3001';
const CANVAS_WIDTH = 640;
const CANVAS_HEIGHT = 360;
const MOVE_STEP = 14;
const EMOTES = ['👋', '🐧', '🎉', '☕'] as const;
const ACTIONS: readonly AvatarAction[] = ['idle', 'dance', 'wave', 'sit'];

interface ChatEntry {
  readonly id: string;
  readonly playerId: string;
  readonly username: string;
  readonly text: string;
  readonly timestamp: number;
}

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const socketRef = useRef<TypedSocket | null>(null);
  const sceneRef = useRef<CampusRoomScene | null>(null);

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [socketStatus, setSocketStatus] = useState<'connecting' | 'connected' | 'disconnected'>(
    'connecting',
  );
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [usernameInput, setUsernameInput] = useState('PingüinoUCAB');
  const [activeRoom, setActiveRoom] = useState<RoomId>('constanza-verolini');
  const [joined, setJoined] = useState(false);
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [chatLog, setChatLog] = useState<readonly ChatEntry[]>([]);
  const [npcDialog, setNpcDialog] = useState<NpcDialogPayload | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${SERVER_URL}/health`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as HealthResponse;
      })
      .then((data) => {
        setHealth(data);
        setHealthError(null);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setHealthError(err instanceof Error ? err.message : 'Error al consultar /health');
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const socket: TypedSocket = io(SERVER_URL, {
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketStatus('connected');
      setPlayerId(socket.id ?? null);
    });

    socket.on('disconnect', () => {
      setSocketStatus('disconnected');
      setJoined(false);
    });

    socket.on('connect_error', () => {
      setSocketStatus('disconnected');
    });

    socket.on('room:state', (message) => {
      setRoomState(message.payload);
      setNpcDialog(null);
    });

    socket.on('move', (message) => {
      const { playerId: movedId, x, y, direction } = message.payload;
      setRoomState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          avatars: prev.avatars.map((avatar) =>
            avatar.id === movedId
              ? { ...avatar, position: { x, y }, direction, action: 'walk' }
              : avatar,
          ),
        };
      });
    });

    socket.on('action', (message) => {
      const { playerId: actorId, action } = message.payload;
      setRoomState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          avatars: prev.avatars.map((avatar) =>
            avatar.id === actorId ? { ...avatar, action } : avatar,
          ),
        };
      });
    });

    socket.on('emote', (message) => {
      const { playerId: emoterId, emote } = message.payload;
      setRoomState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          avatars: prev.avatars.map((avatar) =>
            avatar.id === emoterId ? { ...avatar, emote } : avatar,
          ),
        };
      });
    });

    socket.on('chat', (message) => {
      const entry: ChatEntry = {
        id: `${message.timestamp}-${message.payload.playerId}`,
        playerId: message.payload.playerId,
        username: message.payload.username,
        text: message.payload.text,
        timestamp: Date.now(),
      };
      setChatLog((prev) => [...prev.slice(-24), entry]);
    });

    socket.on('npc:dialog', (message) => {
      setNpcDialog(message.payload);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const joinRoom = (roomId: RoomId) => {
    const socket = socketRef.current;
    const trimmed = usernameInput.trim() || 'PingüinoUCAB';
    if (!socket || socketStatus !== 'connected') {
      return;
    }
    setActiveRoom(roomId);
    setJoined(true);
    socket.emit('room:join', createNetworkMessage('room:join', { roomId, username: trimmed }, roomId));
  };

  const moveSelf = (nextX: number, nextY: number, direction: Direction) => {
    const socket = socketRef.current;
    if (!socket || !joined || !playerId) {
      return;
    }
    const clampedX = Math.max(24, Math.min(CANVAS_WIDTH - 24, nextX));
    const clampedY = Math.max(28, Math.min(CANVAS_HEIGHT - 36, nextY));

    setRoomState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        avatars: prev.avatars.map((avatar) =>
          avatar.id === playerId
            ? { ...avatar, position: { x: clampedX, y: clampedY }, direction, action: 'walk' }
            : avatar,
        ),
      };
    });

    socket.emit(
      'move',
      createNetworkMessage('move', { x: clampedX, y: clampedY, direction }, activeRoom),
    );
  };

  useEffect(() => {
    if (!joined) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const selfAvatar = roomState?.avatars.find((a) => a.id === playerId);
      if (!selfAvatar) {
        return;
      }

      let dx = 0;
      let dy = 0;
      let direction: Direction = selfAvatar.direction;

      if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
        dy = -MOVE_STEP;
        direction = 'up';
      } else if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') {
        dy = MOVE_STEP;
        direction = 'down';
      } else if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        dx = -MOVE_STEP;
        direction = 'left';
      } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        dx = MOVE_STEP;
        direction = 'right';
      } else {
        return;
      }

      event.preventDefault();
      moveSelf(selfAvatar.position.x + dx, selfAvatar.position.y + dy, direction);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const scene = new CampusRoomScene();
    sceneRef.current = scene;

    const renderer = new Renderer2D({
      canvas,
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
    });
    renderer.registerScene(scene);
    renderer.switchScene(scene.id);
    renderer.start();

    return () => {
      renderer.stop();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setSnapshot({
      activeRoom,
      roomState,
      playerId,
      chatLog,
    });
  }, [activeRoom, chatLog, playerId, roomState]);

  const handleCanvasClick = (event: MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const selfAvatar = roomState?.avatars.find((a) => a.id === playerId);
    if (!canvas || !selfAvatar || !joined) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const clickX = ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH;
    const clickY = ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT;

    const dx = clickX - selfAvatar.position.x;
    const dy = clickY - selfAvatar.position.y;
    const direction: Direction =
      Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : dy >= 0 ? 'down' : 'up';

    moveSelf(clickX, clickY, direction);
  };

  const handleChatSubmit = (event: FormEvent) => {
    event.preventDefault();
    const socket = socketRef.current;
    const text = chatInput.trim();
    if (!socket || !joined || !text) {
      return;
    }
    socket.emit('chat', createNetworkMessage('chat', { text }, activeRoom));
    setChatInput('');
  };

  const sendAction = (action: AvatarAction) => {
    const socket = socketRef.current;
    if (!socket || !joined) return;
    socket.emit('action', createNetworkMessage('action', { action }, activeRoom));
  };

  const sendEmote = (emote: string) => {
    const socket = socketRef.current;
    if (!socket || !joined) return;
    socket.emit('emote', createNetworkMessage('emote', { emote }, activeRoom));
  };

  const interactNearestNpc = () => {
    const socket = socketRef.current;
    const npc = roomState?.npcs[0];
    if (!socket || !joined || !npc) return;
    socket.emit('npc:interact', createNetworkMessage('npc:interact', { npcId: npc.id }, activeRoom));
  };

  return (
    <main className="app-container">
      <header className="app-header">
        <h1>UCAB-Penguin — Metaverso 2D</h1>
        <p className="subtitle">Campus UCAB Guayana • Muévete con WASD/Flechas o haz clic en el mapa</p>
      </header>

      <section className="controls-bar">
        <input
          type="text"
          value={usernameInput}
          maxLength={32}
          onChange={(e) => setUsernameInput(e.target.value)}
          placeholder="Tu nombre"
          aria-label="Nombre de usuario"
        />
        {ROOM_IDS.map((roomId) => (
          <button
            key={roomId}
            type="button"
            className={joined && activeRoom === roomId ? 'active' : ''}
            disabled={socketStatus !== 'connected'}
            onClick={() => joinRoom(roomId)}
          >
            {joined && activeRoom === roomId ? `En ${roomId}` : `Entrar: ${roomId}`}
          </button>
        ))}
        {joined && roomState?.npcs[0] ? (
          <button type="button" onClick={interactNearestNpc}>
            Hablar con {roomState.npcs[0].name}
          </button>
        ) : null}
      </section>

      {npcDialog ? (
        <section className="npc-banner">
          <strong>NPC:</strong> {npcDialog.text}{' '}
          {npcDialog.minigameId ? <span className="tag">Minijuego: {npcDialog.minigameId}</span> : null}
        </section>
      ) : null}

      <section className="canvas-wrapper">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onClick={handleCanvasClick}
        />
      </section>

      {joined ? (
        <section className="interaction-grid">
          <div className="status-card">
            <h2>Acciones y Emotes</h2>
            <div className="button-group">
              {ACTIONS.map((action) => (
                <button key={action} type="button" onClick={() => sendAction(action)}>
                  {action}
                </button>
              ))}
            </div>
            <div className="button-group">
              {EMOTES.map((emote) => (
                <button key={emote} type="button" onClick={() => sendEmote(emote)}>
                  {emote}
                </button>
              ))}
            </div>
          </div>

          <div className="status-card">
            <h2>Chat de la sala ({roomState?.avatars.length ?? 0} conectados)</h2>
            <div className="chat-log">
              {chatLog.length === 0 ? (
                <p className="subtitle">Sin mensajes todavía.</p>
              ) : (
                chatLog.map((entry) => (
                  <p key={entry.id}>
                    <strong>{entry.username}:</strong> {entry.text}
                  </p>
                ))
              )}
            </div>
            <form className="chat-form" onSubmit={handleChatSubmit}>
              <input
                type="text"
                value={chatInput}
                maxLength={200}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Escribe un mensaje..."
              />
              <button type="submit">Enviar</button>
            </form>
          </div>
        </section>
      ) : null}

      <section className="status-panel">
        <div className="status-card">
          <h2>API /health</h2>
          {health ? (
            <p className="ok">
              Estado: <strong>{health.status}</strong> ({health.service})
            </p>
          ) : healthError ? (
            <p className="error">Sin conexión ({healthError})</p>
          ) : (
            <p>Consultando...</p>
          )}
        </div>

        <div className="status-card">
          <h2>Socket.IO</h2>
          <p className={socketStatus === 'connected' ? 'ok' : 'pending'}>
            Estado: <strong>{socketStatus}</strong>
          </p>
        </div>
      </section>
    </main>
  );
}
