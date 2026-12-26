// Route transitions, scroll restoration and shared animation lifecycle.
(() => {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], body = document.body, root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer:fine)');
  const compact = matchMedia('(max-width: 600px), (pointer: coarse)');
  function adaptMotion() {
    const limited = compact.matches || navigator.connection?.saveData || Number(navigator.deviceMemory || 8) <= 2 || Number(navigator.hardwareConcurrency || 8) <= 2;
    root.classList.toggle('motion-lite', !!limited);
    root.classList.toggle('motion-fade-iris', typeof window.CSS?.registerProperty !== 'function');
  }
  function onMediaChange(query, fn) {
    if (query.addEventListener) query.addEventListener('change', fn); else query.addListener?.(fn)
  }
  adaptMotion();
  onMediaChange(compact, adaptMotion);
  navigator.connection?.addEventListener?.('change', adaptMotion);
  const mandala = $('#mandala-portal'), entrance = $('#entrance'), destination = $('#mandala-destination');
  const MANDALA_ASSEMBLE_MS = 1720, MANDALA_REVEAL_MS = 830;
  // All chapter scenes use the same 2.55-second navigation window.
  const CHAPTER_ASSEMBLE_MS = 1720, CHAPTER_REVEAL_MS = 830;
  const routes = {
    '/': {key: 'entry', title: 'Enter Utkansh', nodes: ['entrance']},
    '/home': {
      key: 'home',
      title: 'Home',
      nodes: ['home', 'about-page', 'ticker', 'artist-trail', 'sponsor-ribbon']
    },
    '/experience': {key: 'experience', title: 'Experience', nodes: ['experience', 'worlds']},
    '/events': {key: 'events', title: 'Events', nodes: ['events']},
    '/events/cultural': {key: 'cultural-events', title: 'Cultural Events', nodes: ['cultural-events']},
    '/events/technical': {key: 'technical-events', title: 'Technical Events', nodes: ['technical-events']},
    '/proshows': {key: 'proshows', title: 'Mega Star', nodes: ['artists']},
    '/reveal': {key: 'proshows', title: 'Mega Star', nodes: ['artists']},
    '/accommodation': {key: 'accommodation', title: 'Stay', nodes: ['accommodation']},
    '/sponsors': {
      key: 'home',
      title: 'Home',
      nodes: ['home', 'about-page', 'ticker', 'artist-trail', 'sponsor-ribbon']
    },
    '/about': {key: 'about', title: 'About Utkansh', nodes: ['about-page']},
    '/developers': {key: 'team', title: 'Team', nodes: ['team-page']},
    '/team': {key: 'team', title: 'Team', nodes: ['team-page']},
    '/updates': {key: 'updates', title: 'Festival updates', nodes: ['updates-page']},
    '/portal': {key: 'portal', title: 'Club portal', nodes: ['portal-dialog']}
  };
  const oldHashes = {
    home: '/home',
    experience: '/experience',
    worlds: '/experience',
    events: '/events',
    artists: '/proshows',
    mystery: '/proshows?focus=mystery',
    accommodation: '/accommodation',
    sponsors: '/sponsors',
    about: '/about'
  };
  function resolve(path) {
    if (routes[path]) return routes[path];
    if (/^\/events\/[a-zA-Z0-9-]+$/.test(path)) return {
      key: 'event-detail',
      title: 'Event details',
      nodes: ['route-detail'],
      id: path.split('/')[2]
    };
    if (/^\/proshows\/(mohit|jubin)$/.test(path)) return {
      key: 'artist-detail',
      title: path.endsWith('mohit') ? 'Mohit Chauhan' : 'Jubin Nautiyal',
      nodes: ['route-detail'],
      id: path.split('/')[2]
    };
    return null
  }
  function norm(url) {
    let u = new URL(url, location.origin);
    if (u.pathname === '/' && oldHashes[u.hash.slice(1)]) u = new URL(oldHashes[u.hash.slice(1)], location.origin);
    if (u.origin === location.origin && u.pathname === '/sponsors') u = new URL('/home#sponsor-ribbon', location.origin);
    if (u.origin === location.origin && u.pathname === '/reveal') u = new URL('/proshows?focus=mystery', location.origin);
    if (u.pathname === '/events' && u.searchParams.has('category')) u = new URL('/events/' + (u.searchParams.get('category').toLowerCase() === 'technical' ? 'technical' : 'cultural'), location.origin);
    return u
  }
  // The Home route alone owns the past-partner ribbon. All other public
  // pages share the footer shell, not its copy or visual treatment.
  const common = ['about'];
  const footerContent = {
    home: ['NIT JALANDHAR', 'Until the<br>next <em>encore.</em>', 'Utkansh is the annual techno-cultural festival of Dr. B. R. Ambedkar National Institute of Technology, Jalandhar.'],
    events: ['UTKANSH ’27 EVENTS', 'Find your <em>moment.</em>', 'From culture and creativity to technology and innovation, discover the events that bring our campus to life.'],
    'cultural-events': ['CULTURAL EVENTS', 'Let your <em>art speak.</em>', 'Dance, music, theatre, fashion and more. The 2027 cultural event schedule will be announced soon.'],
    'technical-events': ['TECHNICAL EVENTS', 'Bring ideas <em>to life.</em>', 'Discover innovation and student-led technical competitions once the 2027 programme is announced.'],
    'event-detail': ['UTKANSH ’27 EVENTS', 'Make it <em>your moment.</em>', 'Explore event details and keep an eye on the official registration announcements.'],
    proshows: ['MEGA STAR', 'The stage <em>awaits.</em>', 'Celebrate the voices of past Star Nights and look forward to the next chapter of Utkansh.'],
    'artist-detail': ['STAR NIGHT ARCHIVE', 'Voices that <em>stay with us.</em>', 'Revisit the remarkable performers and moments that have defined Utkansh.'],
    accommodation: ['STAY AT UTKANSH', 'A home away <em>from home.</em>', 'Accommodation and booking details will be shared as soon as arrangements are confirmed.'],
    team: ['TEAM UTKANSH', 'Together, <em>we create.</em>', 'Meet the students working behind the scenes to bring Utkansh ’27 to life.'],
    experience: ['THE UTKANSH EXPERIENCE', 'Celebrate what <em>moves you.</em>', 'Discover art, culture, music and innovation across Utkansh.'],
    about: ['ABOUT UTKANSH', 'Where culture <em>comes alive.</em>', 'A celebration of student creativity and the cultural spirit of NIT Jalandhar.'],
    updates: ['FESTIVAL UPDATES', 'The next <em>chapter.</em>', 'Follow the official festival announcements as Utkansh ’27 takes shape.']
  };
  function renderFooter(key) {
    const c = footerContent[key] || footerContent.home;
    $('#about').dataset.footerPage = key;
    $('#footer-eyebrow').textContent = c[0];
    $('#footer-heading').innerHTML = c[1];
    $('#footer-copy').textContent = c[2];
  }
  let currentUrl = null, busy = false, queued = null, ready = false, routeEpoch = 0, popEpoch = 0, scrollSaveTimer = 0;
  const navigationHistory = window.festHistory, homeMotion = window.festHomeMotion;
  function renderArtist(id) {
    const d = window.festArtistData?.[id], area = $('#route-detail');
    if (!d) {
      area.innerHTML = '<h2>Artist not found.</h2>';
      return
    }
    area.innerHTML = '<a class="return-link" href="/proshows">All proshows</a><div class="eyebrow">' + d.tag + '</div><h2>' + d.title + '</h2><img class="modal-photo" src="' + d.image + '" alt="' + d.title + '"><p>' + d.desc + '</p><div class="modal-source">' + d.source + '</div><div class="detail-actions"><a class="pill light" href="/proshows?focus=mystery">Discover the mystery artist</a></div>'
  }
  function applyRoute(url, {position = null} = {}) {
    let routeLoad = null;
    const r = resolve(url.pathname) || routes['/home'];
    currentUrl = url;
    const epoch = ++routeEpoch;
    body.dataset.route = r.key;
    body.classList.toggle('intro-open', r.key === 'entry');
    for (const el of $('#main').children) {
      const key = el.id || (el.classList.contains('ticker') ? 'ticker' : '');
      const visible = r.nodes.includes(key) || (r.key !== 'entry' && r.key !== 'portal' && common.includes(key));
      el.hidden = !visible;
      el.inert = !visible;
      el.classList.toggle('route-visible', visible)
    }
    renderFooter(r.key);
    entrance.classList.remove('closed');
    entrance.setAttribute('aria-hidden', String(r.key !== 'entry'));
    $$('nav a').forEach(a => {
      const p = new URL(a.href).pathname;
      const active = url.pathname === p || (p === '/events' && ['event-detail', 'cultural-events', 'technical-events'].includes(r.key)) || (p === '/proshows' && r.key === 'artist-detail');
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current')
    });
    const d = $('#detail-dialog');
    if (d.open) d.close();
    $('#menu').classList.remove('open');
    $('.menu-toggle').setAttribute('aria-expanded', 'false');
    document.title = (r.key === 'entry' ? 'Utkansh ’27 — Colours to Culture' : r.title + ' · Utkansh ’27');
    // Disable smooth scrolling during route replacement so the next page starts at the top.
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    requestAnimationFrame(() => root.style.removeProperty('scroll-behavior'));
    if (r.key === 'home') $('#home').querySelector('.hero-content').classList.add('visible');
    if (r.key === 'portal') window.festPortal?.open();
    if (['events', 'cultural-events', 'technical-events'].includes(r.key)) routeLoad = window.festPortal?.events({filters: position?.filters});
    if (r.key === 'event-detail') window.festPortal?.detail(r.id);
    if (r.key === 'artist-detail') renderArtist(r.id);
    // A direct route can contain reveal elements not yet observed; show them before the transition opens.
    r.nodes.forEach(k => {
      const n = document.getElementById(k);
      if (n) n.querySelectorAll('.reveal').forEach(e => e.classList.add('visible'))
    });
    requestAnimationFrame(() => {
      if (epoch === routeEpoch && r.key !== 'entry') $('#main').setAttribute('tabindex', '-1')
    });
    return routeLoad;
  }
  // Background tabs and battery-saving mobile browsers can suspend RAF.
  // A bounded paint wait and early completion on hiding avoid stuck overlays.
  const pause = ms => new Promise(resolve => {
    if (document.hidden || reduced.matches) {
      resolve();
      return
    }
    const finish = () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', check);
      resolve()
    };
    const check = () => {
      if (document.hidden) finish()
    };
    const timer = setTimeout(finish, ms);
    document.addEventListener('visibilitychange', check);
  });
  const paint = () => Promise.race([new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))), new Promise(resolve => setTimeout(resolve, 90))]);
  // An in-page Home link is a scroll, not another chapter transition.
  function scrollHomeAnchor(url, behavior = 'auto') {
    if (url.pathname !== '/home') return;
    const target = ['#about-page', '#sponsor-ribbon'].includes(url.hash) ? document.getElementById(url.hash.slice(1)) : null;
    if (target) {
      const top = target.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({top, behavior})
    }
  }
  // Restore only after the destination is visible and the animated overlay is
  // removed. New destinations open at the top; history entries keep their own
  // scroll and search state, including different visits to the same URL.
  function scrollDestination(url, position, {focus = false} = {}) {
    if (position && navigationHistory.restore(position, {focus})) return;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    if (url.pathname === '/home' && url.hash) scrollHomeAnchor(url);
    if (url.pathname === '/proshows') {
      const focus = url.searchParams.get('focus'), target = focus === 'mystery' ? $('#mystery') : focus === 'dj-nights' ? $('#dj-nights') : null;
      if (target) window.scrollTo({top: target.getBoundingClientRect().top + window.scrollY - 85, behavior: 'auto'});
    }
    requestAnimationFrame(() => root.style.removeProperty('scroll-behavior'));
  }
  async function settle(pending) {
    if (pending) await Promise.race([Promise.resolve(pending). catch (() => {}), new Promise(resolve => setTimeout(resolve, 950))])
  }
  function resumeHome(skipVisible = false) {
    homeMotion.sync({active: ready && !busy && body.dataset.route === 'home', skipVisible})
  }
  function drainQueue() {
    if (queued) {
      const next = queued;
      queued = null;
      navigate(next.path, next.options)
    }
  }
  async function navigate(path, {pop = false, initial = false, state = null, source = null} = {}) {
    const u = norm(path);
    if (u.origin !== location.origin || !resolve(u.pathname)) return false;
    if (!ready && !initial || busy) {
      queued = {path: u.href, options: {pop, initial, state, source}};
      return true
    }
    clearTimeout(scrollSaveTimer);
    scrollSaveTimer = 0;
    if (!pop) navigationHistory.capture(source);
    const samePage = currentUrl?.pathname === u.pathname && currentUrl?.search === u.search;
    if (!initial && samePage && currentUrl?.hash !== u.hash && u.pathname === '/home') {
      const position = pop ? navigationHistory.select(u, state) : null;
      if (!pop) navigationHistory.push(u);
      currentUrl = u;
      if (pop) {
        scrollDestination(u, position, {focus: true});
        resumeHome(true)
      }
      else if (u.hash) scrollHomeAnchor(u, reduced.matches ? 'auto' : 'smooth');
      else window.scrollTo({top: 0, behavior: 'auto'});
      return true;
    }
    if (!initial && samePage && currentUrl?.hash === u.hash && !pop) {
      window.scrollTo({top: 0, behavior: reduced.matches ? 'auto' : 'smooth'});
      return true
    }
    busy = true;
    homeMotion.sync({active: false});
    const r = resolve(u.pathname), animated = !initial && !reduced.matches && !document.hidden && !pop;
    const useMandala = currentUrl?.pathname === '/' && r.key === 'home', epochAtStart = popEpoch;
    let position = null, applied = false, routeLoad = null;
    try {
      if (animated) {
        if (useMandala) await beginMandala(r.title); else await beginChapter(r);
      }
      // If Back/Forward was pressed while a scene was assembling, its queued
      // history destination takes precedence over the interrupted navigation.
      if (epochAtStart === popEpoch) {
        if (pop) position = navigationHistory.select(u, state);
        else if (!initial) navigationHistory.push(u);
        routeLoad = applyRoute(u, {position});
        applied = true;
        if (animated) {
          if (useMandala) await revealMandala(); else await revealChapter()
        }
        if (pop) await settle(routeLoad);
      }
    } finally {
      endTransition();
      busy = false;
      if (applied && epochAtStart === popEpoch) {
        if (!initial && r.key !== 'entry' && !position) $('#main').focus({preventScroll: true});
        scrollDestination(u, position, {focus: pop});
        resumeHome(pop);
      }
    }
    drainQueue();
    return true
  }
  window.festNavigate = path => navigate(path);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target && a.target !== '_self' || a.hasAttribute('download')) return;
    const href = a.getAttribute('href');
    if (href.startsWith('#') && !['#about-page', '#sponsor-ribbon'].includes(href)) return;
    let u;
    try {
      u = norm(a.href)
    } catch{
      return
    }
    if (u.origin === location.origin && resolve(u.pathname)) {
      e.preventDefault();
      if (a.classList.contains('return-link') && navigationHistory.canReturn(u)) {
        history.back();
        return
      }
      navigate(u.href, {source: a});
    }
  }, true);
  window.addEventListener('popstate', e => {
    popEpoch++;
    clearTimeout(scrollSaveTimer);
    scrollSaveTimer = 0;
    if (!busy && ready) navigationHistory.capture(null, false);
    navigate(location.href, {pop: true, state: e.state});
  });
  // Throttle replaceState to avoid browser history write limits. In-page
  // clicks also save synchronously immediately before departing.
  window.addEventListener('scroll', () => {
    if (!ready || busy || scrollSaveTimer) return;
    scrollSaveTimer = setTimeout(() => {
      scrollSaveTimer = 0;
      if (!busy && ready) navigationHistory.capture()
    }, 500);
  }, {passive: true});
  window.addEventListener('pagehide', () => {
    if (ready && !busy) navigationHistory.capture()
  });
  // At 1.72 s the rings are aligned. Change the route while fully covered,
  // then let the 830 ms iris/fly-through reveal the page (2.55 s total).
  async function beginMandala(label) {
    destination.textContent = label;
    body.classList.add('navigating');
    mandala.hidden = false;
    mandala.classList.remove('is-revealing');
    await paint();
    await pause(MANDALA_ASSEMBLE_MS);
  }
  async function revealMandala() {
    await paint();
    mandala.classList.add('is-revealing');
    await pause(MANDALA_REVEAL_MS);
  }
  function endMandala() {
    mandala.hidden = true;
    mandala.classList.remove('is-revealing');
    body.classList.remove('navigating');
  }
  async function beginChapter(r) {
    body.classList.add('navigating');
    window.festChapters.begin(r.key, r.title);
    await paint();
    await pause(CHAPTER_ASSEMBLE_MS);
  }
  async function revealChapter() {
    await paint();
    window.festChapters.reveal();
    await pause(CHAPTER_REVEAL_MS)
  }
  function endTransition() {
    endMandala();
    window.festChapters.end()
  }
  const first = norm(location.href), firstPosition = navigationHistory.initialize(first);
  const firstLoad = applyRoute(first, {position: firstPosition});
  async function prepare() {
    try {
      if (first.pathname !== '/' && !reduced.matches && !document.hidden) {
        const r = resolve(first.pathname) || routes['/home'];
        await beginChapter(r);
        body.classList.remove('initializing');
        await revealChapter();
      }
      if (firstPosition) await settle(firstLoad);
    } finally {
      endTransition();
      body.classList.remove('initializing');
      ready = true;
      scrollDestination(first, firstPosition);
      resumeHome(!!firstPosition);
      drainQueue();
    }
  }
  const sponsorPause = $('#sponsor-pause');
  sponsorPause.addEventListener('click', () => {
    const paused = body.classList.toggle('sponsor-paused');
    sponsorPause.textContent = paused ? '▶' : 'Ⅱ';
    sponsorPause.setAttribute('aria-label', paused ? 'Resume sponsor animation' : 'Pause sponsor animation');
    sponsorPause.title = paused ? 'Resume sponsor animation' : 'Pause sponsor animation'
  });
  // No continuous canvas render loop. Update a small transform-only cursor cue
  // only when a real mouse moves, and leave touchscreens/native cursors alone.
  const ring = $('#cursor-ring');
  let frame = 0, px = 0, py = 0, interactive = false;
  function hideRing() {
    ring.classList.remove('active')
  }
  function moveRing(e) {
    if (e.pointerType !== 'mouse' || reduced.matches || !fine.matches || busy || !['home', 'entry'].includes(body.dataset.route)) {
      hideRing();
      return
    }
    px = e.clientX;
    py = e.clientY;
    interactive = !!e.target.closest('a,button,input');
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      ring.classList.toggle('interactive', interactive);
      ring.style.transform = 'translate3d(' + (px - 16) + 'px,' + (py - 16) + 'px,0)';
      ring.classList.add('active')
    })
  }
  // Cursor-reactive entrance emblem. This is event-driven (not a continuous
  // animation), so it remains enabled even when the OS requests reduced motion.
  const entranceEmblem = $('#entrance-emblem');
  const entranceWrap = $('.entrance-emblem-wrap');
  let emblemFrame = 0, emblemTransform = '';
  const resetEntranceEmblem = () => {
    if (!entranceEmblem) return;
    entranceEmblem.style.transform = 'translate3d(0,0,0) rotateX(0deg) rotateY(0deg) scale(1)';
  };
  if (entranceEmblem && entranceWrap) {
    window.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || body.dataset.route !== 'entry' || entrance.classList.contains('closed')) {
        resetEntranceEmblem();
        return;
      }
      const rect = entranceWrap.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, (e.clientX - (rect.left + rect.width / 2)) / Math.max(1, window.innerWidth * .48)));
      const ny = Math.max(-1, Math.min(1, (e.clientY - (rect.top + rect.height / 2)) / Math.max(1, window.innerHeight * .48)));
      // Deliberately visible travel and tilt: the emblem leans toward the pointer.
      const x = nx * 42;
      const y = ny * 34;
      const rx = -ny * 23;
      const ry = nx * 27;
      emblemTransform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) scale(1.075)`;
      if (!emblemFrame) emblemFrame = requestAnimationFrame(() => {
        emblemFrame = 0;
        entranceEmblem.style.transform = emblemTransform;
      });
    }, {passive:true});
    window.addEventListener('pointerleave', resetEntranceEmblem, {passive:true});
    window.addEventListener('blur', resetEntranceEmblem);
  }
  window.addEventListener('pointermove', moveRing, {passive: true});
  document.documentElement.addEventListener('pointerleave', hideRing);
  window.addEventListener('blur', hideRing);
  window.addEventListener('pointerdown', hideRing, {passive: true});
  prepare();
})();
