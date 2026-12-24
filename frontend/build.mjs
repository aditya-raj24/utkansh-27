import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = path.join(root, 'dist');

async function renderPage() {
  let html = await readFile(path.join(root, 'index.html'), 'utf8');
  const include = /^<!-- include: ([a-z-]+) -->\n/gm;

  for (const marker of html.matchAll(include)) {
    const partial = await readFile(
      path.join(root, 'src/partials', marker[1] + '.html'),
      'utf8'
    );
    html = html.replace(marker[0], () => partial);
  }

  return html;
}

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

// Preserve the public URL layout used by the current website.
await cp(path.join(root, 'public'), output, { recursive: true });
await cp(path.join(root, 'src/styles'), output, { recursive: true });
await cp(path.join(root, 'src/scripts'), output, { recursive: true });
await writeFile(path.join(output, 'index.html'), await renderPage());

console.log('Frontend built into frontend/dist');
