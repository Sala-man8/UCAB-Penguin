import { createServer, type Server as HttpServer } from 'node:http';
import cors from 'cors';
import express, { type Express } from 'express';
import { Server as SocketIOServer } from 'socket.io';
import { ROOM_IDS, type HealthResponse } from '@ucab-penguin/shared';

export interface ServerOptions {
  readonly clientUrl?: string;
}

export interface ServerInstance {
  readonly app: Express;
  readonly httpServer: HttpServer;
  readonly io: SocketIOServer;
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

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: clientUrl,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    socket.on('ping', (ack?: (response: string) => void) => {
      socket.emit('pong', { timestamp: new Date().toISOString() });
      if (typeof ack === 'function') {
        ack('pong');
      }
    });
  });

  return { app, httpServer, io };
}
