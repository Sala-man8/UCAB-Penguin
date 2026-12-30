import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ROOM_IDS, type HealthResponse } from '@ucab-penguin/shared';
import { createServerInstance, type ServerInstance } from './app.js';

describe('GET /health', () => {
  let instance: ServerInstance;
  let baseUrl = '';

  beforeAll(async () => {
    instance = createServerInstance({ clientUrl: 'http://localhost:5173' });
    await new Promise<void>((resolve) => {
      instance.httpServer.listen(0, '127.0.0.1', () => {
        const address = instance.httpServer.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      instance.io.close((err) => {
        if (err) {
          reject(err);
          return;
        }
        resolve();
      });
    });
  });

  it('responds with 200 and a valid HealthResponse payload', async () => {
    const response = await fetch(`${baseUrl}/health`);
    expect(response.status).toBe(200);

    const body = (await response.json()) as HealthResponse;
    expect(body.status).toBe('ok');
    expect(body.service).toBe('@ucab-penguin/server');
    expect(body.rooms).toEqual([...ROOM_IDS]);
    expect(typeof body.timestamp).toBe('string');
  });
});
