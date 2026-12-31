import { createServer, type Server as HttpServer } from 'node:http';
import cors from 'cors';
import express, { type Express } from 'express';
import { Server as SocketIOServer, type Socket } from 'socket.io';
import {
  ROOM_IDS,
  createNetworkMessage,
  parseClientMessage,
  type ClientToServerEvents,
  type HealthResponse,
  type ServerToClientEvents,
} from '@ucab-penguin/shared';
import { RoomManager } from './rooms.js';

export interface ServerOptions {
  readonly clientUrl?: string;
}

export interface ServerInstance {
  readonly app: Express;
  readonly httpServer: HttpServer;
  readonly io: SocketIOServer<ClientToServerEvents, ServerToClientEvents>;
  readonly roomManager: RoomManager;
}

type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

function emitSocketError(socket: TypedSocket, code: string, message: string): void {
  socket.emit('error', createNetworkMessage('error', { code, message }));
}

export function createApp(options: ServerOptions = {}): Express {
  const clientUrl = options.clientUrl ?? process.env['CLIENT_URL'] ?? 'http://localhost:5173';
  const app = express();

  app.use(
    cors({
      origin: clientUrl,
      credentials: true,
    }),
  );
  app.use(express.json());

  app.get('/health', (_req, res) => {
    const payload: HealthResponse = {
      status: 'ok',
      service: '@ucab-penguin/server',
      timestamp: new Date().toISOString(),
      rooms: ROOM_IDS,
    };
    res.status(200).json(payload);
  });

  return app;
}

export function createServerInstance(options: ServerOptions = {}): ServerInstance {
  const clientUrl = options.clientUrl ?? process.env['CLIENT_URL'] ?? 'http://localhost:5173';
  const app = createApp({ clientUrl });
  const httpServer = createServer(app);
  const roomManager = new RoomManager();

  const io = new SocketIOServer<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: {
      origin: clientUrl,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    socket.on('ping', (ack) => {
      socket.emit('pong', { timestamp: new Date().toISOString() });
      if (typeof ack === 'function') {
        ack('pong');
      }
    });

    socket.on('room:join', (rawMessage) => {
      const parsed = parseClientMessage(rawMessage);
      if (!parsed.ok || parsed.data.type !== 'room:join') {
        emitSocketError(socket, 'INVALID_PAYLOAD', parsed.ok ? 'Invalid room:join' : parsed.error);
        return;
      }

      const { roomId, username } = parsed.data.payload;
      const { previousRoomId, roomState } = roomManager.joinRoom(socket.id, roomId, username);

      if (previousRoomId) {
        void socket.leave(previousRoomId);
        io.to(previousRoomId).emit(
          'room:state',
          createNetworkMessage('room:state', roomManager.getRoomState(previousRoomId), previousRoomId),
        );
      }

      void socket.join(roomId);
      io.to(roomId).emit('room:state', createNetworkMessage('room:state', roomState, roomId));
    });

    socket.on('room:leave', (rawMessage) => {
      const parsed = parseClientMessage(rawMessage);
      if (!parsed.ok || parsed.data.type !== 'room:leave') {
        emitSocketError(socket, 'INVALID_PAYLOAD', parsed.ok ? 'Invalid room:leave' : parsed.error);
        return;
      }

      const left = roomManager.leaveRoom(socket.id);
      if (!left) {
        return;
      }

      void socket.leave(left.roomId);
      io.to(left.roomId).emit(
        'room:state',
        createNetworkMessage('room:state', left.roomState, left.roomId),
      );
    });

    socket.on('move', (rawMessage) => {
      const parsed = parseClientMessage(rawMessage);
      if (!parsed.ok || parsed.data.type !== 'move') {
        emitSocketError(socket, 'INVALID_PAYLOAD', parsed.ok ? 'Invalid move' : parsed.error);
        return;
      }

      const { x, y, direction } = parsed.data.payload;
      const moved = roomManager.moveAvatar(socket.id, x, y, direction);
      if (!moved) {
        emitSocketError(socket, 'NOT_IN_ROOM', 'Join a room before moving');
        return;
      }

      socket.to(moved.roomId).emit(
        'move',
        createNetworkMessage(
          'move',
          { playerId: socket.id, x, y, direction },
          moved.roomId,
        ),
      );
    });

    socket.on('chat', (rawMessage) => {
      const parsed = parseClientMessage(rawMessage);
      if (!parsed.ok || parsed.data.type !== 'chat') {
        emitSocketError(socket, 'INVALID_PAYLOAD', parsed.ok ? 'Invalid chat' : parsed.error);
        return;
      }

      const avatar = roomManager.getAvatar(socket.id);
      if (!avatar) {
        emitSocketError(socket, 'NOT_IN_ROOM', 'Join a room before sending chat messages');
        return;
      }

      io.to(avatar.roomId).emit(
        'chat',
        createNetworkMessage(
          'chat',
          {
            playerId: socket.id,
            username: avatar.username,
            text: parsed.data.payload.text,
          },
          avatar.roomId,
        ),
      );
    });

    socket.on('action', (rawMessage) => {
      const parsed = parseClientMessage(rawMessage);
      if (!parsed.ok || parsed.data.type !== 'action') {
        emitSocketError(socket, 'INVALID_PAYLOAD', parsed.ok ? 'Invalid action' : parsed.error);
        return;
      }

      const updated = roomManager.setAvatarAction(socket.id, parsed.data.payload.action);
      if (!updated) {
        emitSocketError(socket, 'NOT_IN_ROOM', 'Join a room before performing actions');
        return;
      }

      io.to(updated.roomId).emit(
        'action',
        createNetworkMessage(
          'action',
          { playerId: socket.id, action: parsed.data.payload.action },
          updated.roomId,
        ),
      );
    });

    socket.on('emote', (rawMessage) => {
      const parsed = parseClientMessage(rawMessage);
      if (!parsed.ok || parsed.data.type !== 'emote') {
        emitSocketError(socket, 'INVALID_PAYLOAD', parsed.ok ? 'Invalid emote' : parsed.error);
        return;
      }

      const updated = roomManager.setAvatarEmote(socket.id, parsed.data.payload.emote);
      if (!updated) {
        emitSocketError(socket, 'NOT_IN_ROOM', 'Join a room before sending emotes');
        return;
      }

      io.to(updated.roomId).emit(
        'emote',
        createNetworkMessage(
          'emote',
          { playerId: socket.id, emote: parsed.data.payload.emote },
          updated.roomId,
        ),
      );
    });

    socket.on('npc:interact', (rawMessage) => {
      const parsed = parseClientMessage(rawMessage);
      if (!parsed.ok || parsed.data.type !== 'npc:interact') {
        emitSocketError(
          socket,
          'INVALID_PAYLOAD',
          parsed.ok ? 'Invalid npc:interact' : parsed.error,
        );
        return;
      }

      const roomId = roomManager.getPlayerRoom(socket.id);
      if (!roomId) {
        emitSocketError(socket, 'NOT_IN_ROOM', 'Join a room before interacting with NPCs');
        return;
      }

      const dialog = roomManager.interactWithNpc(socket.id, parsed.data.payload.npcId);
      if (!dialog) {
        emitSocketError(socket, 'NPC_NOT_FOUND', 'NPC not found in current room');
        return;
      }

      socket.emit('npc:dialog', createNetworkMessage('npc:dialog', dialog, roomId));
    });

    socket.on('disconnect', () => {
      const left = roomManager.leaveRoom(socket.id);
      if (left) {
        io.to(left.roomId).emit(
          'room:state',
          createNetworkMessage('room:state', left.roomState, left.roomId),
        );
      }
    });
  });

  return { app, httpServer, io, roomManager };
}
