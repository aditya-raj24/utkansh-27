import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Festival API and static routes. Authentication is supplied only by a
// verified, server-side identity adapter; it is not inferred from headers.
const defaultAssetsDirectory = fileURLToPath(new URL('../frontend/dist/', import.meta.url));
const contentTypes = {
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
const json = (data, status = 200) => new Response(JSON.stringify(data), {status, headers: {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff'
}});
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const categories = ['Culture', 'Music', 'Dance', 'Dramatics', 'Fashion', 'Art', 'Photography', 'Literary', 'Technical', 'Other'];
const tidy = (x, n = 250) => typeof x === 'string' ? x.trim().slice(0, n) : '';
const normalizeEmail = x => tidy(x, 254).toLowerCase();
function safeUrl(value) {
  const s = tidy(value, 1400);
  if (!s) return '';
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : ''
  } catch{
    return ''
  }
}
async function identity(req, env) {
  if (typeof env.authenticate !== 'function') return null;
  // The adapter must validate the session/token with the chosen provider.
  // Caller-controlled email or user ID headers are never accepted.
  const user = await env.authenticate(req);
  const id = tidy(user?.id, 250);
  const email = normalizeEmail(user?.email);
  return id && emailRe.test(email) ? { id, email } : null;
}
async function getSession(req, env) {
  const user = await identity(req, env);
  if (!user) return {role: 'visitor', club: null};
  const admins = String(env.FEST_ADMIN_EMAIL || '').split(',').map(normalizeEmail).filter(Boolean);
  if (admins.includes(user.email)) return {role: 'admin', email: user.email, club: null, id: user.id};
  const row = await env.DB.prepare('SELECT club FROM club_members WHERE email = ?').bind(user.email).first();
  return {
    role: row ? 'president' : 'viewer',
    email: user.email,
    club: row?.club || null,
    id: user.id
  }
}
function parseEvent(r) {
  try {
    return {
      ...JSON.parse(r.payload),
      id: r.id,
      club: r.club,
      title: r.title,
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at
    }
  } catch{
    return null
  }
}
function validateEvent(b, club) {
  const title = tidy(b.title, 110), category = tidy(b.category, 30), description = tidy(b.description, 3500), status = b.status === 'published' ? 'published' : 'draft';
  if (!title || !club || !categories.includes(category) || !description) throw new Error('Title, club, category and description are required.');
  const date = tidy(b.date, 20);
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Enter a valid date.');
  const image = tidy(b.image, 210000);
  if (image && !/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(image) && !safeUrl(image)) throw new Error('Poster must be a valid image or URL.');
  const rulebook = safeUrl(b.rulebook), registration = safeUrl(b.registration);
  if (b.rulebook && !rulebook || b.registration && !registration) throw new Error('Use a valid HTTP or HTTPS link.');
  return {
    title,
    category,
    description,
    status,
    date,
    time: tidy(b.time, 60),
    venue: tidy(b.venue, 150),
    team: tidy(b.team, 100),
    fee: tidy(b.fee, 80),
    prize: tidy(b.prize, 100),
    eligibility: tidy(b.eligibility, 500),
    contact: tidy(b.contact, 200),
    rules: tidy(b.rules, 2500),
    rulebook,
    registration,
    image,
    club
  }
}
function mutatingAllowed(req) {
  const origin = req.headers.get('origin');
  return req.headers.get('x-fest-request') === '1' && (!origin || origin === new URL(req.url).origin)
}
async function api(req, env, path) {
  if (!env.DB) return json({error: 'Event database is not configured.'}, 503);
  const method = req.method, session = await getSession(req, env);
  if (path === '/api/session' && method === 'GET') {
    const {id, ...result} = session;
    return json(result)
  }
  if (path === '/api/events' && method === 'GET') {
    const result = await env.DB.prepare("SELECT * FROM events WHERE status='published' ORDER BY updated_at DESC LIMIT 500").all();
    return json({events: result.results.map(parseEvent).filter(Boolean)})
  }
  if (!['admin', 'president'].includes(session.role)) return json({error: 'Your account has not been assigned a club-president role.'}, 403);
  if (!['GET', 'HEAD'].includes(method) && !mutatingAllowed(req)) return json({error: 'Invalid request origin.'}, 403);
  if (path === '/api/members') {
    if (session.role !== 'admin') return json({error: 'Admin access required.'}, 403);
    if (method === 'GET') {
      const r = await env.DB.prepare('SELECT email,club,created_at FROM club_members ORDER BY club,email').all();
      return json({members: r.results})
    }
    if (method === 'POST') {
      const b = await req.json(), email = normalizeEmail(b.email), club = tidy(b.club, 100);
      if (!emailRe.test(email) || !club) return json({error: 'Enter a valid president email and club name.'}, 400);
      await env.DB.prepare('INSERT INTO club_members(email,club) VALUES(?,?) ON CONFLICT(email) DO UPDATE SET club=excluded.club').bind(email, club).run();
      return json({ok: true})
    }
    if (method === 'DELETE') {
      const b = await req.json();
      await env.DB.prepare('DELETE FROM club_members WHERE email=?').bind(normalizeEmail(b.email)).run();
      return json({ok: true})
    }
  }
  if (path === '/api/manage/events' && method === 'GET') {
    const q = session.role === 'admin' ? env.DB.prepare('SELECT * FROM events ORDER BY updated_at DESC LIMIT 500') : env.DB.prepare('SELECT * FROM events WHERE club=? ORDER BY updated_at DESC LIMIT 500').bind(session.club);
    const r = await q.all();
    return json({events: r.results.map(parseEvent).filter(Boolean)})
  }
  if (path === '/api/manage/events' && method === 'POST') {
    const b = await req.json();
    const club = session.role === 'admin' ? tidy(b.club, 100) : session.club;
    let data;
    try {
      data = validateEvent(b, club)
    } catch (e) {
      return json({error: e.message}, 400)
    }
    const id = crypto.randomUUID();
    await env.DB.prepare('INSERT INTO events(id,club,title,status,payload,created_by) VALUES(?,?,?,?,?,?)').bind(id, club, data.title, data.status, JSON.stringify(data), session.id).run();
    return json({id, ok: true}, 201)
  }
  const match = path.match(/^\/api\/manage\/events\/([a-zA-Z0-9-]+)$/);
  if (match) {
    const id = match[1], row = await env.DB.prepare('SELECT * FROM events WHERE id=?').bind(id).first();
    if (!row) return json({error: 'Event not found.'}, 404);
    if (session.role !== 'admin' && row.club !== session.club) return json({error: 'You can only modify your own club events.'}, 403);
    if (method === 'DELETE') {
      await env.DB.prepare('DELETE FROM events WHERE id=?').bind(id).run();
      return json({ok: true})
    }
    if (method === 'PUT') {
      const b = await req.json();
      const club = session.role === 'admin' ? (tidy(b.club, 100) || row.club) : session.club;
      let data;
      try {
        data = validateEvent(b, club)
      } catch (e) {
        return json({error: e.message}, 400)
      }
      await env.DB.prepare('UPDATE events SET club=?,title=?,status=?,payload=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(club, data.title, data.status, JSON.stringify(data), id).run();
      return json({id, ok: true})
    }
  }
  return json({error: 'Not found.'}, 404)
}
export function createApp({ assetsDirectory = defaultAssetsDirectory } = {}) {
  const root = path.resolve(assetsDirectory);
  return {
    async fetch(request, env = {}) {
      const url = new URL(request.url);
      const p = url.pathname;
      if (p.startsWith('/api/')) {
        try {
          if (!['GET', 'HEAD'].includes(request.method)) {
            const n = Number(request.headers.get('content-length') || 0);
            if (n > 260000) return json({error: 'Event content is too large.'}, 413)
          }
          return await api(request, env, p)
        } catch (e) {
          console.error('Festival API error', e?.message);
          return json({error: 'The festival service could not complete this request.'}, 500)
        }
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', {status: 405});
      const isPage = ['/', '/home', '/experience', '/events', '/proshows', '/reveal', '/accommodation', '/sponsors', '/about', '/developers', '/team', '/updates', '/portal'].includes(p) || /^\/events\/[A-Za-z0-9-]+$/.test(p) || /^\/proshows\/(mohit|jubin)$/.test(p);
      const key = isPage ? '/index.html' : p;
      const filename = path.resolve(root, '.' + key);
      if (!filename.startsWith(root + path.sep)) return new Response('Not found', { status: 404 });
      try {
        const content = await readFile(filename);
        const headers = {
          'Content-Type': contentTypes[path.extname(filename)] || 'application/octet-stream',
          'Cache-Control': key === '/index.html' ? 'no-cache' : 'public, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
        };
        return new Response(request.method === 'HEAD' ? null : content, { headers });
      } catch (error) {
        if (['ENOENT', 'ENOTDIR', 'EISDIR'].includes(error.code)) {
          return new Response('Not found', { status: 404 });
        }
        console.error('Static asset error:', error.message);
        return new Response('Unable to serve this resource.', { status: 500 });
      }
    },
  };
}
