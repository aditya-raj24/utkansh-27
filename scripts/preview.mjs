import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { Readable } from 'node:stream';
import worker from '../dist/server/index.js';

// A disposable local preview. Do not use this adapter as a production host.
const database = new DatabaseSync(':memory:');
const migrations = new URL('../database/migrations/', import.meta.url);
for (const filename of (await readdir(migrations)).filter(name => name.endsWith('.sql')).sort()) {
  database.exec(await readFile(new URL(filename, migrations), 'utf8'));
}

// Minimal implementation of the D1 methods used by this application.
const DB = {
  prepare(query) {
    const statement = database.prepare(query);
    let params = [];
    return {
      bind(...values) {
        params = values;
        return this;
      },
      async first() {
        return statement.get(...params) ?? null;
      },
      async all() {
        return { results: statement.all(...params) };
      },
      async run() {
        return statement.run(...params);
      },
    };
  },
};

const host = '127.0.0.1';
const port = Number(process.env.PORT || 8000);
const origin = `http://${host}:${port}`;
const server = createServer(async (request, response) => {
  try {
    const headers = new Headers();
    for (const [key, value] of Object.entries(request.headers)) {
      if (value !== undefined) headers.set(key, Array.isArray(value) ? value.join(', ') : value);
    }
    // Public preview only. Never trust identity headers supplied by a browser.
    headers.delete('oai-authenticated-user-id');
    headers.delete('oai-authenticated-user-email');

    const method = request.method || 'GET';
    const init = { method, headers };
    if (method !== 'GET' && method !== 'HEAD') {
      init.body = Readable.toWeb(request);
      init.duplex = 'half';
    }
    const result = await worker.fetch(new Request(new URL(request.url, origin), init), { DB });
    response.writeHead(result.status, Object.fromEntries(result.headers));
    response.end(Buffer.from(await result.arrayBuffer()));
  } catch (error) {
    console.error('Preview request failed:', error.message);
    response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Local preview error.');
  }
});

server.listen(port, host, () => {
  console.log(`Utkansh public preview: ${origin}`);
  console.log('The database is in memory; real sign-in and admin access are unavailable.');
});
