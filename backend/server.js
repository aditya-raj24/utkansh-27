import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { createApp } from './app.js';
import { createDatabase } from './database.js';

const app = createApp();
const DB = await createDatabase();
const host = '127.0.0.1';
const port = Number(process.env.PORT || 8000);
const origin = `http://${host}:${port}`;

// The local server intentionally has no authentication adapter. Real account
// sign-in and persistent storage will be configured separately.
const server = createServer(async (request, response) => {
  try {
    const headers = new Headers();
    for (const [key, value] of Object.entries(request.headers)) {
      if (value !== undefined) headers.set(key, Array.isArray(value) ? value.join(', ') : value);
    }

    const method = request.method || 'GET';
    const init = { method, headers };
    if (method !== 'GET' && method !== 'HEAD') {
      init.body = Readable.toWeb(request);
      init.duplex = 'half';
    }

    const result = await app.fetch(new Request(new URL(request.url, origin), init), { DB });
    response.writeHead(result.status, Object.fromEntries(result.headers));
    response.end(Buffer.from(await result.arrayBuffer()));
  } catch (error) {
    console.error('Request failed:', error.message);
    response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Server error.');
  }
});

server.listen(port, host, () => {
  console.log(`Utkansh development server: ${origin}`);
  console.log('Public preview with a temporary database. Account sign-in is not configured.');
});

server.on('close', () => DB.close());
