import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
// Formatting is not an application contract. Normalize whitespace for legacy
// source-shape assertions; VM execution below still uses the actual scripts.
const compactJS = source => source.replace(/\s*([=,:;\[\]{}()?!&|<>+*])\s*/g, '$1');
const compactCSS = source => source.replace(/;\s+/g, ';').replace(/\{\s+/g, '{');
const sql = new DatabaseSync(':memory:');
sql.exec((await readFile('database/migrations/0000_event_portal.sql', 'utf8')).replaceAll('--> statement-breakpoint', ''));
const DB = {prepare(q) {
  let vals = [];
  const p = sql.prepare(q);
  return {
    bind(...v) {
      vals = v;
      return this
    },
    async first() {
      return p.get(...vals) || null
    },
    async all() {
      return {results: p.all(...vals)}
    },
    async run() {
      return p.run(...vals)
    }
  }
}};
const env = {DB, FEST_ADMIN_EMAIL: 'owner@example.test'};
const code = await readFile('dist/server/index.js', 'utf8');
const app = (await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))).default;
const req = async(path, email, method = 'GET', body) => {
  const headers = {
    'Content-Type': 'application/json',
    'X-Fest-Request': '1',
    'Origin': 'https://example.test'
  };
  if (email) {
    headers['oai-authenticated-user-id'] = 'id-' + email;
    headers['oai-authenticated-user-email'] = email
  }
  const r = await app.fetch(new Request('https://example.test' + path, {method, headers, body: body === undefined ? undefined : JSON.stringify(body)}), env);
  return {status: r.status, data: await r.json()}
};
assert.equal((await req('/api/session', 'owner@example.test')).data.role, 'admin');
assert.equal((await req('/api/session', 'a@example.test')).data.role, 'viewer');
for (const [email, club] of [['a@example.test', 'Music Club'], ['b@example.test', 'Dance Club']]) assert.equal((await req('/api/members', 'owner@example.test', 'POST', {email, club})).status, 200);
assert.equal((await req('/api/session', 'a@example.test')).data.role, 'president');
assert.equal((await req('/api/members', 'a@example.test')).status, 403);
assert.equal((await req('/api/manage/events', 'other@example.test')).status, 403);
const values = {
  club: 'Dance Club',
  title: 'Test event',
  category: 'Music',
  description: 'Test description',
  status: 'draft',
  fee: '100',
  prize: '500'
};
const created = await req('/api/manage/events', 'a@example.test', 'POST', values);
assert.equal(created.status, 201);
const id = created.data.id;
assert.equal((await req('/api/manage/events', 'a@example.test')).data.events[0].club, 'Music Club');
assert.equal((await req('/api/manage/events', 'b@example.test')).data.events.length, 0);
assert.equal((await req('/api/events', null)).data.events.length, 0);
assert.equal((await req('/api/manage/events/' + id, 'b@example.test', 'PUT', {...values, status: 'published'})).status, 403);
assert.equal((await req('/api/manage/events/' + id, 'b@example.test', 'DELETE')).status, 403);
assert.equal((await req('/api/manage/events/' + id, 'a@example.test', 'PUT', {...values, status: 'published'})).status, 200);
assert.equal((await req('/api/events', null)).data.events.length, 1);
assert.equal((await req('/api/manage/events/' + id, 'owner@example.test', 'PUT', {...values, status: 'draft', club: 'Music Club'})).status, 200);
assert.equal((await req('/api/events', null)).data.events.length, 0);
assert.equal((await req('/api/members', 'owner@example.test', 'DELETE', {email: 'a@example.test'})).status, 200);
assert.equal((await req('/api/manage/events', 'a@example.test')).status, 403);
const page = await app.fetch(new Request('https://example.test/'), env);
assert.equal(page.status, 200);
assert.doesNotMatch(await page.text(), /Organizing an event\?|Open club portal/);
console.log('Passed: route serving, admin identity, president assignment, club isolation, draft visibility, publication, admin editing and revocation');

for (const route of [
  '/',
  '/home',
  '/experience',
  '/events',
  '/events/cultural',
  '/events/technical',
  '/events/example-dance',
  '/proshows',
  '/proshows/jubin',
  '/reveal',
  '/accommodation',
  '/sponsors',
  '/about',
  '/developers',
  '/team',
  '/updates',
  '/portal'
]) {
  const page = await app.fetch(new Request('https://example.test' + route), env);
  assert.equal(page.status, 200, route);
  assert.match(await page.text(), /id="mandala-portal"/);
}
for (const route of [
  '/motion.js',
  '/motion.css',
  '/portal.js',
  '/assets/hero.webp',
  '/assets/colours.webp',
  '/colours.css',
  '/assets/heritage-poster.webp',
  '/assets/heritage-poster-mobile.webp',
  '/assets/dj-night.webp',
  '/poster.css'
]) {
  const resource = await app.fetch(new Request('https://example.test' + route), env);
  assert.equal(resource.status, 200, route);
  assert.ok((await resource.arrayBuffer()).byteLength > 100);
}
assert.equal((await app.fetch(new Request('https://example.test/no-such-route'), env)).status, 404);
console.log('Passed: 15 direct page routes, deep links, motion modules, image asset, and expected 404.');
const home = await app.fetch(new Request('https://example.test/home'), env);
const html = await home.text(), start = html.indexOf('id="artist-trail"'), end = html.indexOf('id="route-detail"'), trail = html.slice(start, end);
assert.ok(html.indexOf('id="home"') < start && start < end, 'artist trail is between the hero and end of home trail');
assert.ok(trail.indexOf('Jubin Nautiyal') < trail.indexOf('Mohit Chauhan') && trail.indexOf('Mohit Chauhan') < trail.indexOf('Mystery Artist') && trail.indexOf('Mystery Artist') < trail.indexOf('A great Punjabi Singer'));
assert.match(trail, /not a confirmed 2027 booking/);
for (const route of ['/artist-trail.css', '/assets/punjabi-teaser.webp']) {
  const res = await app.fetch(new Request('https://example.test' + route), env);
  assert.equal(res.status, 200);
  assert.ok((await res.arrayBuffer()).byteLength > 100)
}
console.log('Passed: home artist trail card order and placement, teaser disclosure and assets.');
const hero = html.slice(html.indexOf('id="home"'), html.indexOf('id="artist-trail"'));
assert.equal((hero.match(/class="hero-emblem(?: [^"]*)?"/g) || []).length, 2);
assert.match(hero, /DR\. B\. R\. AMBEDKAR NIT JALANDHAR PRESENTS/);
const logo = await app.fetch(new Request('https://example.test/assets/utkansh-emblem-transparent.png'), env);
assert.equal(logo.status, 200);
assert.equal(logo.headers.get('content-type'), 'image/png');
console.log('Passed: both Utkansh emblems render from bundled original reference.');
const entry = await app.fetch(new Request('https://example.test/'), env);
const entryHtml = await entry.text();
assert.match(entryHtml, /id="enter-experience" href="\/home"/);
assert.match(entryHtml, /id="mandala-portal" class="mandala-portal" hidden aria-hidden="true"/);
assert.doesNotMatch(entryHtml, /id="heritage-gateway"|id="transition"|id="loading-screen"/);
assert.equal((entryHtml.match(/class="mandala-plane plane-/g) || []).length, 5);
const mandalaCSS = await app.fetch(new Request('https://example.test/mandala.css'), env);
assert.equal(mandalaCSS.status, 200);
const mcss = await mandalaCSS.text();
assert.match(mcss, /perspective: 1000px/);
assert.match(mcss, /transform-style: preserve-3d/);
assert.match(mcss, /mandala-iris/);
assert.match(mcss, /mandala-flythrough/);
assert.match(mcss, /prefers-reduced-motion/);
const motion = await app.fetch(new Request('https://example.test/motion.js'), env);
const gjs = compactJS(await motion.text());
assert.match(gjs, /MANDALA_ASSEMBLE_MS=1720,MANDALA_REVEAL_MS=830/);
assert.match(gjs, /if\(useMandala\)await beginMandala[(]r.title[)]/);
assert.match(gjs, /if\(useMandala\)await revealMandala[(][)]/);
assert.match(gjs, /currentUrl\?\.pathname==='\/'&&r.key==='home'/);
assert.match(gjs, /animated=!initial&&!reduced.matches/);
assert.doesNotMatch(gjs, /gateway-opening|route-covered|route-opening/);
console.log('Passed: five vector planes, CSS 3D perspective, 2.55-second mandala iris, old transitions removed, reduced-motion bypass.');
const nav = html.slice(html.indexOf('<nav aria-label="Main navigation"'), html.indexOf('</nav>'));
assert.match(nav, />Mega Star</);
assert.match(nav, />Team</);
assert.doesNotMatch(nav, /About Utkansh|Developers/);
assert.doesNotMatch(html, /[✳✦⭐✴]/);
assert.ok(html.indexOf('id="home"') < html.indexOf('id="about-page"') && html.indexOf('id="about-page"') < html.indexOf('id="artist-trail"'));
assert.match(html, /id="cultural-search"/);
assert.match(html, /id="technical-search"/);
assert.equal((html.match(/To Be Announced <em>Soon<\/em>/g) || []).length, 2);
assert.match(html, /class="college-logo" src="\/assets\/nitj-logo.png"/);
const nitLogo = await app.fetch(new Request('https://example.test/assets/nitj-logo.png'), env);
assert.equal(nitLogo.status, 200);
assert.equal(nitLogo.headers.get('content-type'), 'image/png');
const publicCode = compactJS(await (await app.fetch(new Request('https://example.test/portal.js'), env)).text());
assert.match(publicCode, /cultural-tba/);
assert.match(publicCode, /technical-tba/);
assert.doesNotMatch(publicCode, /Rhythm of the Campus/);
assert.match(publicCode, /More Info/);
assert.match(publicCode, /register-pending/);
assert.match(publicCode, /e.placeholder\?'To Be Announced Soon':e.title/);
assert.doesNotMatch(gjs, /canvas.getContext\('2d'\)/);
assert.match(gjs, /is-revealing/);
assert.match(gjs, /homeMotion.sync/);
assert.doesNotMatch(gjs, /soundEnabled/);
console.log('Passed: responsive refresh markup, star removal, logo, homepage About placement, pending cards, Team and Stay, heritage navigation and revised navigation.');
assert.doesNotMatch(html, /id="sound-toggle"|class="date-note"|Make your prediction|id="home-launch"/);
assert.match(html, /id="mandala-portal" class="mandala-portal"/);
assert.match(html, /id="about-storybook"/);
assert.doesNotMatch(html, /class="performance-stage about-performance"/);
for (const role of ['dancer', 'bhangra', 'shehnai', 'dhol']) {
  const path = '/assets/heritage-' + role + '.webp';
  const res = await app.fetch(new Request('https://example.test' + path), env);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'image/webp');
  assert.ok((await res.arrayBuffer()).byteLength > 100);
}
const performanceCSS = await (await app.fetch(new Request('https://example.test/performance.css'), env)).text();
assert.match(compactCSS(performanceCSS), /title-float 5\.5s ease-in-out infinite/);
assert.match(compactCSS(performanceCSS), /trail-sync-left 4s linear infinite;animation-delay:0s/);
assert.match(compactCSS(performanceCSS), /animation-name:trail-sync-right/);
assert.match(compactCSS(performanceCSS), /trail-merge 4s linear infinite/);
assert.match(gjs, /resumeHome/);
console.log('Passed: preserved performance sprites, floating headline, artist trail and About scroll reveal.');

for (const kind of ['cultural', 'technical']) {
  const resp = await app.fetch(new Request('https://example.test/events/' + kind), env);
  assert.equal(resp.status, 200);
  assert.match(html, new RegExp('href="/events/' + kind + '"'));
  assert.match(gjs, new RegExp("'/events/" + kind + "'"));
}
for (const slug of ['canara', 'icici', 'hdfc', 'jiosaavn', 'ntpc', 'bis']) {
  const response = await app.fetch(new Request('https://example.test/assets/sponsor-' + slug + '.svg'), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/svg+xml');
}
const audio = await app.fetch(new Request('https://example.test/assets/opening-melody.mp3'), env);
assert.equal(audio.status, 200);
assert.equal(audio.headers.get('content-type'), 'audio/mpeg');
assert.match(html, /id="opening-melody"/);
assert.match(gjs, /openingMelody.play\(\)/);
assert.match(mcss, /mandala-align/);
assert.match(html, /class="team-footer-link" href="\/team">Team Utkansh/);
assert.doesNotMatch(html, /Unofficial design prototype · Theme, dates and lineup pending approval/);
console.log('Passed: category deep links, sponsor logos, original audio, mandala motion and footer.');

const footer = html.slice(html.indexOf('<footer'), html.indexOf('</footer>'));
assert.equal((footer.match(/<a\s/g) || []).length, 1);
assert.match(footer, /href="\/team">Team Utkansh<\/a>/);
assert.doesNotMatch(footer, /footer-links/);
console.log('Passed: only Team Utkansh remains in footer; soft original opening melody.');

assert.match(gjs, /const common=\['about'\]/);
assert.match(gjs, /nodes:\['home','about-page','ticker','artist-trail','sponsor-ribbon'\]/);
assert.match(gjs, /new URL[(]'\/home#sponsor-ribbon',location.origin[)]/);
assert.match(mcss, /body:not[(]\[data-route="home"\][)] #sponsor-ribbon/);
assert.match(html, /2026 supporters · 2027 partnerships not confirmed/);
assert.equal((html.match(/id="sponsor-ribbon"/g) || []).length, 1);
for (const id of ['footer-eyebrow', 'footer-heading', 'footer-copy']) assert.match(footer, new RegExp('id="' + id + '"'));
for (const page of ['events', 'cultural-events', 'technical-events', 'proshows', 'accommodation', 'team']) assert.ok(gjs.includes(page + ':[') || gjs.includes("'" + page + "':['"));
assert.match(gjs, /renderFooter[(]r.key[)]/);
console.log('Passed: Home-only partners, legacy sponsor redirect, page-specific footer content, cultural and technical pending cards.');

// Exercise the route-specific vector scene factory without a browser or a WebGL loop.
const chapterJS = await (await app.fetch(new Request('https://example.test/chapters.js'), env)).text();
const chapterCSS = await (await app.fetch(new Request('https://example.test/chapter-transitions.css'), env)).text();
const visual = {innerHTML: '', replaceChildren() {
  this.innerHTML = ''
}}, label = {textContent: ''};
const classes = new Set();
const container = {
  dataset: {},
  hidden: true,
  classList: {add(c) {
    classes.add(c)
  }, remove(c) {
    classes.delete(c)
  }},
  querySelector(s) {
    return s === '.chapter-visual' ? visual : label
  }
};
const context = {window: {}, document: {querySelector() {
  return container
}}};
vm.runInNewContext(chapterJS, context);
const factory = context.window.festChapters;
const mappings = {
  home: ['colour', 'powder-bloom'],
  about: ['storybook', 'heritage-book'],
  events: ['phulkari', 'embroidery-grid'],
  'cultural-events': ['dhol', 'beat-rings'],
  'technical-events': ['circuit', 'tech-motif'],
  proshows: ['spotlight', 'rising-mic'],
  accommodation: ['jharokha', 'journey-arch'],
  team: ['threads', 'unity-thread']
};
const scenes = new Set();
for (const [key, [scene, shape]] of Object.entries(mappings)) {
  factory.begin(key, key);
  assert.equal(container.dataset.chapter, scene);
  assert.equal(container.hidden, false);
  assert.equal(label.textContent, key);
  assert.ok(visual.innerHTML.includes(shape));
  assert.ok(!scenes.has(visual.innerHTML));
  scenes.add(visual.innerHTML);
  assert.ok(chapterCSS.includes('data-chapter="' + scene + '"'));
  factory.reveal();
  assert.ok(classes.has('is-revealing'));
  factory.end();
  assert.equal(container.hidden, true);
  assert.equal(visual.innerHTML, '');
}
assert.match(html, /id="chapter-transition".*hidden aria-hidden="true"/);
assert.match(chapterCSS, /prefers-reduced-motion:reduce/);
assert.match(gjs, /CHAPTER_ASSEMBLE_MS=1720,CHAPTER_REVEAL_MS=830/);
assert.match(gjs, /homeMotion.sync\(\{active:false\}\)/);
assert.match(gjs, /scrollDestination\(u,position,\{focus:pop\}\);resumeHome\(pop\)/);
console.log('Passed: eight unique chapter factories, 2.55-second timing, scroll book gating and cleanup, reduced-motion handling.');

// The compact/mobile variant keeps the same scene and reduces particle count.
factory.begin('home', 'Home');
const desktopDots = (visual.innerHTML.match(/<circle\b/g) || []).length;
factory.end();
context.window.matchMedia = () => ({matches: true});
factory.begin('home', 'Home');
const mobileDots = (visual.innerHTML.match(/<circle\b/g) || []).length;
assert.ok(mobileDots < desktopDots && mobileDots > 50);
assert.match(visual.innerHTML, /powder-bloom/);
factory.end();
for (const key of Object.keys(mappings)) {
  factory.begin(key, key);
  if (visual.innerHTML.startsWith('<svg')) assert.equal((visual.innerHTML.match(/<g(?:\s|>)/g) || []).length, (visual.innerHTML.match(/<\/g>/g) || []).length, key + ' SVG groups');
  factory.end();
}
const polish = await (await app.fetch(new Request('https://example.test/polish.css'), env)).text();
assert.equal((polish.match(/\.heritage-word>span:nth-child\(/g) || []).length, 7);
assert.match(polish, /background-clip:text/);
assert.match(polish, /forced-colors:active/);
assert.match(polish, /motion-fade-iris/);
assert.match(polish, /prefers-reduced-motion:reduce/);
assert.match(polish, /max-height:480px/);
assert.match(polish, /not \(height:100svh\)/);
assert.match(gjs, /document.hidden/);
assert.match(gjs, /query.addListener/);
assert.match(gjs, /motion-lite/);
console.log('Passed: seven unique hero colours, mobile particle budget, SVG balance, legacy viewport/mask and reduced-motion fallbacks.');

// Public organizer prompt removed; direct authenticated workspace route and APIs remain.
assert.doesNotMatch(html, /Organizing an event\?|class="club-call"|Open club portal/);
assert.match(html, /id="portal-dialog"/);
const mega = html.slice(html.indexOf('id="mega-nights"'), html.indexOf('class="ticker"'));
assert.equal((mega.match(/<a class="mega-[^"]+" href=/g) || []).length, 4);
for (const label of ['Mega Star', 'Cultural', 'Technical', 'DJ Nights']) assert.ok(mega.includes('<span>' + label + '</span>'));
assert.match(mega, /href="\/proshows\?focus=dj-nights"/);
assert.match(html, /id="dj-nights"/);
assert.match(mega, /class="mega-technical" href="\/events\/technical"/);
assert.match(mega, /\/assets\/tech.webp/);
assert.match(publicCode, /events:async\(\{filters\}=\{\}\)/);
assert.match(gjs, /history.back\(\)/);
assert.match(gjs, /pop:true,state:e.state/);
const historyCode = await (await app.fetch(new Request('https://example.test/history.js'), env)).text();
// Simulate a browser history stack with independent entries for the same URL.
let historyStack = [], historyIndex = - 1, scroll = 0;
const hist = {
  state: null,
  scrollRestoration: 'auto',
  replaceState(st, _, url) {
    this.state = st;
    if (historyIndex < 0) {
      historyIndex = 0;
      historyStack.push({st, url})
    } else historyStack[historyIndex] = {st, url}
  },
  pushState(st, _, url) {
    this.state = st;
    historyStack = historyStack.slice(0, historyIndex + 1);
    historyStack.push({st, url});
    historyIndex++
  }
};
const histRoot = {style: {scrollBehavior: '', removeProperty() {}}};
const historyWin = {
  history: hist,
  innerWidth: 1200,
  innerHeight: 800,
  scrollX: 0,
  get scrollY() {
    return scroll
  },
  scrollTo(x, y) {
    scroll = y
  }
};
const historyDocument = {
  documentElement: histRoot,
  getElementById() {
    return null
  },
  querySelector() {
    return null
  }
};
const histContext = {
  window: historyWin,
  document: historyDocument,
  location: {origin: 'https://example.test'},
  URL,
  requestAnimationFrame: fn => fn()
};
vm.runInNewContext(historyCode, histContext);
const navHistory = historyWin.festHistory;
const homeUrl = new URL('https://example.test/home'), techUrl = new URL('https://example.test/events/technical');
assert.equal(navHistory.initialize(homeUrl), null);
assert.equal(hist.scrollRestoration, 'manual');
scroll = 1840;
navHistory.capture();
const homeEntry = hist.state;
navHistory.push(techUrl);
assert.equal(navHistory.canReturn(homeUrl), true);
scroll = 233;
navHistory.capture();
const techEntry = hist.state;
// Native popstate has already selected the destination before outgoing capture.
historyIndex = 0;
hist.state = homeEntry;
navHistory.capture(null, false);
assert.equal(hist.state.festivalKey, homeEntry.festivalKey);
const restoredHome = navHistory.select(homeUrl, homeEntry);
navHistory.restore(restoredHome);
assert.equal(scroll, 1840);
historyIndex = 1;
hist.state = techEntry;
navHistory.capture(null, false);
navHistory.restore(navHistory.select(techUrl, techEntry));
assert.equal(scroll, 233);
navHistory.push(homeUrl);
scroll = 600;
navHistory.capture();
assert.notEqual(hist.state.festivalKey, homeEntry.festivalKey);
// Relative link position survives layout shifts.
let linkTop = 120;
const card = {
  getAttribute: () => '/events/technical',
  getBoundingClientRect: () => ({top: linkTop, bottom: linkTop + 80}),
  closest: s => s === '[hidden]' ? null : scope,
  focus() {
    this.focused = true
  }
};
const scope = {id: 'about-page', querySelectorAll: () => [card]};
historyDocument.getElementById = id => id === 'about-page' ? scope : null;
scroll = 1600;
const clicked = navHistory.capture(card);
linkTop = 420;
navHistory.restore(clicked, {focus: true});
assert.equal(scroll, 1900);
assert.equal(card.focused, true);
console.log('Passed: organizer removal, four Home cards, category link, browser history restoration, per-entry scroll and clicked-card offset.');

const homeCode = await (await app.fetch(new Request('https://example.test/home-sections.js'), env)).text();
const homeCss = await (await app.fetch(new Request('https://example.test/home-sections.css'), env)).text();
assert.match(compactCSS(homeCss), /prefers-reduced-motion:reduce/);
assert.match(compactCSS(homeCss), /max-width:830px/);
assert.match(compactJS(homeCode), /DURATION=2550,REVEAL=1720/);
// Exercise the scroll section controller without a browser or external animation library.
const cl = () => {
  const set = new Set;
  return {
    add(...v) {
      v.forEach(x => set.add(x))
    },
    remove(...v) {
      v.forEach(x => set.delete(x))
    },
    contains: v => set.has(v)
  }
};
const host = {
  dataset: {},
  classList: cl(),
  contains() {
    return false
  },
  setAttribute() {},
  removeAttribute() {},
  box: {top: 100, bottom: 700, height: 600},
  getBoundingClientRect() {
    return this.box
  },
  closest() {
    return null
  },
  addEventListener() {},
  appendChild(panel) {
    panel.parentElement = this
  }
};
const art = {offsetHeight: 260, style: {}};
const panel = {
  querySelector() {
    return art
  },
  id: 'about-storybook',
  className: '',
  hidden: true,
  style: {},
  offsetHeight: 260,
  parentElement: host,
  innerHTML: '',
  setAttribute() {},
  replaceChildren() {
    this.innerHTML = ''
  }
};
const handlers = {}, scheduled = [], timers = new Map();
let tid = 0;
const mq = {matches: false, addEventListener() {}};
const scrollWindow = {
  innerHeight: 800,
  addEventListener(name, fn) {
    handlers[name] = fn
  },
  festChapters: {scene: () => '<svg></svg>'}
};
const scrollDoc = {
  hidden: false,
  body: {classList: cl()},
  querySelector(s) {
    return s === '.about-poster' ? host : s === '#about-storybook' ? panel : null
  },
  addEventListener() {}
};
vm.runInNewContext(homeCode, {
  window: scrollWindow,
  document: scrollDoc,
  matchMedia: () => mq,
  requestAnimationFrame(fn) {
    scheduled.push(fn);
    return scheduled.length
  },
  cancelAnimationFrame() {},
  setTimeout(fn, ms) {
    timers.set(++tid, {fn, ms});
    return tid
  },
  clearTimeout(id) {
    timers.delete(id)
  }
});
const flush = () => {
  while (scheduled.length) scheduled.shift()()
};
scrollWindow.festHomeMotion.sync({active: true});
flush();
assert.equal(panel.hidden, false);
assert.equal(host.classList.contains('section-motion-active'), true);
// Decorative art may fade, but the section stays completely covered until 2550ms.
const revealTimer = [...timers.values()].find(t => t.ms === 1720);
revealTimer.fn();
assert.equal(host.classList.contains('section-motion-reveal'), true);
assert.equal(host.classList.contains('section-motion-active'), true);
assert.equal(panel.hidden, false);
const finishTimer = [...timers.values()].find(t => t.ms === 2550);
finishTimer.fn();
assert.equal(panel.hidden, true);
assert.equal(host.classList.contains('section-motion-active'), false);
assert.match(compactCSS(homeCss), /section-motion-active>:[^}]+visibility:hidden!important;opacity:0!important/);
assert.match(compactCSS(homeCss), /position:absolute;inset:0;width:100%;height:100%/);
// Leaving upwards or downwards stops the scene and re-arms it.
host.box = {top: - 710, bottom: - 110, height: 600};
handlers.scroll();
flush();
assert.equal(panel.hidden, true);
host.box = {top: - 100, bottom: 500, height: 600};
handlers.scroll();
flush();
assert.equal(panel.hidden, false);
host.box = {top: 810, bottom: 1410, height: 600};
handlers.scroll();
flush();
assert.equal(panel.hidden, true);
host.box = {top: 400, bottom: 1000, height: 600};
handlers.scroll();
flush();
assert.equal(panel.hidden, false);
// Navigation away and reduced-motion do not leave an overlay behind.
scrollWindow.festHomeMotion.sync({active: false});
assert.equal(panel.hidden, true);
mq.matches = true;
scrollWindow.festHomeMotion.sync({active: true});
flush();
assert.equal(panel.hidden, true);
console.log('Passed: bidirectional scroll re-entry, animation teardown, 2.55-second duration and reduced-motion bypass.');
