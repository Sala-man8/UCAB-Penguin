import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createServerInstance } from './app.js';

const dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(dirname, '../../.env') });
dotenv.config();

const rawPort = process.env['PORT'];
const parsedPort = rawPort ? Number.parseInt(rawPort, 10) : 3001;
const port = Number.isNaN(parsedPort) ? 3001 : parsedPort;

const { httpServer } = createServerInstance();

httpServer.listen(port, () => {
  console.log(`[server] UCAB-Penguin listening on http://localhost:${port}`);
});
