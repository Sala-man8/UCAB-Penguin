import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { ROOM_IDS, type HealthResponse } from '@ucab-penguin/shared';

const SERVER_URL = import.meta.env.VITE_SERVER_URL ?? 'http://localhost:3001';

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [socketStatus, setSocketStatus] = useState<'connecting' | 'connected' | 'disconnected'>(
    'connecting',
  );
  const [lastPong, setLastPong] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(40, 40, canvas.width - 80, canvas.height - 80);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Campus UCAB Guayana — Canvas 2D', canvas.width / 2, canvas.height / 2 - 10);

    ctx.fillStyle = '#bae6fd';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`Salas: ${ROOM_IDS.join(' • ')}`, canvas.width / 2, canvas.height / 2 + 24);
  }, []);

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

    return () => {
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const socket = io(SERVER_URL, {
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      setSocketStatus('connected');
      socket.emit('ping', (reply: string) => {
        setLastPong(reply);
      });
    });

    socket.on('disconnect', () => {
      setSocketStatus('disconnected');
    });

    socket.on('connect_error', () => {
      setSocketStatus('disconnected');
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <main className="app-container">
      <header className="app-header">
        <h1>Hola mundo — Metaverso UCAB Guayana</h1>
        <p className="subtitle">Scaffold Monorepo TypeScript (Canvas 2D + Express + Socket.IO)</p>
      </header>

      <section className="canvas-wrapper">
        <canvas ref={canvasRef} width={640} height={320} />
      </section>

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
            {lastPong ? ` (ping -> ${lastPong})` : ''}
          </p>
        </div>

        <div className="status-card">
          <h2>Salas compartidas (@ucab-penguin/shared)</h2>
          <ul>
            {ROOM_IDS.map((room) => (
              <li key={room}>{room}</li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
