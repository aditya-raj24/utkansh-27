import { readdir, readFile, mkdir, writeFile, rm, cp } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const frontend = path.join(root, 'frontend');
const output = path.join(root, 'dist');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.ttf': 'font/ttf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
};

// Keep the existing public URLs stable even though the source directories
// are separated by responsibility.
const assets = {};

function addAsset(url, content, extension) {
  if (assets[url]) throw new Error(`Duplicate asset URL: ${url}`);
  assets[url] = [types[extension] || 'application/octet-stream', content.toString('base64')];
}

async function collectAssets(directory, prefix) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const filename = path.join(directory, entry.name);
    const url = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      await collectAssets(filename, url);
    } else {
      addAsset(url, await readFile(filename), path.extname(filename));
    }
  }
}

async function renderPage() {
  let html = await readFile(path.join(frontend, 'index.html'), 'utf8');
  const marker = /^<!-- include: ([a-z-]+) -->\n/gm;
  for (const match of html.matchAll(marker)) {
    const partial = await readFile(path.join(frontend, 'partials', match[1] + '.html'), 'utf8');
    html = html.replace(match[0], () => partial);
  }
  return Buffer.from(html);
}

async function build() {
  addAsset('/index.html', await renderPage(), '.html');
  await collectAssets(path.join(frontend, 'styles'), '');
  await collectAssets(path.join(frontend, 'scripts'), '');
  await collectAssets(path.join(frontend, 'assets'), '/assets');

  await rm(output, { recursive: true, force: true });
  await mkdir(path.join(output, 'server'), { recursive: true });
  await mkdir(path.join(output, '.openai'), { recursive: true });
  await cp(path.join(root, '.openai/hosting.json'), path.join(output, '.openai/hosting.json'));

  const worker = await readFile(path.join(root, 'backend/worker.js'), 'utf8');
  const bundle = 'const ASSETS = ' + JSON.stringify(assets) + ';\n' + worker;
  await writeFile(path.join(output, 'server/index.js'), bundle);
  console.log(`Built worker and ${Object.keys(assets).length} embedded assets`);
}

await build();
