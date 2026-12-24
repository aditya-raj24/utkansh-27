// Per-entry history state and scroll-anchor restoration.
/* Store a scroll snapshot for each history entry, not merely each route.
   The clicked link's identity and viewport offset help when screen sizes or
   dynamically loaded event cards change. No server-side or personal storage. */
(() => {
  'use strict';
  const h = window.history, positions = new Map();
  let entry = null, serial = 0;
  const full = url => url.pathname + url.search + url.hash;
  const makeId = () => Date.now().toString(36) + '-' + (++serial).toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  function create(url, parent = null) {
    return {
      festival: true,
      festivalKey: makeId(),
      url: full(url),
      parentUrl: parent?.url || null,
      position: null
    }
  }
  function write(state, url) {
    try {
      h.replaceState(state, '', full(url));
    } catch{/* In restricted webviews the in-memory entry still works. */}
  }
  function initialize(url) {
    try {
      h.scrollRestoration = 'manual'
    } catch{}
    const existing = h.state;
    entry = existing?.festivalKey && existing.url === full(url) ? existing : create(url);
    if (existing?.position && existing.festivalKey === entry.festivalKey) positions.set(entry.festivalKey, existing.position);
    write(entry, url);
    return saved();
  }
  function linkIdentity(link) {
    if (!link || !link.closest) return null;
    const scope = link.closest('section[id],footer[id],nav[id],header[id]') || document.querySelector('#main');
    if (!scope?.id) return null;
    const href = link.getAttribute('href'), matches = [...scope.querySelectorAll('a[href]')].filter(a => a.getAttribute('href') === href);
    const box = link.getBoundingClientRect();
    if (matches.indexOf(link) < 0 || box.bottom <= 0 || box.top >= window.innerHeight) return null;
    return {scope: scope.id, href, index: matches.indexOf(link), offset: box.top};
  }
  function capture(link = null, writeState = true) {
    if (!entry) return null;
    const p = {
      x: window.scrollX || 0,
      y: window.scrollY || 0,
      width: window.innerWidth,
      anchor: linkIdentity(link),
      filters: {}
    };
    for (const key of ['cultural', 'technical']) p.filters[key] = document.getElementById(key + '-search')?.value || '';
    positions.set(entry.festivalKey, p);
    entry = {...entry, position: p};
    // popstate changes history.state before it dispatches. Never overwrite
    // that incoming entry with an outgoing page's scroll position.
    if (writeState && h.state?.festivalKey === entry.festivalKey) write(entry, new URL(entry.url, location.origin));
    return p;
  }
  function saved() {
    return entry && (positions.get(entry.festivalKey) || entry.position) || null
  }
  function push(url) {
    const next = create(url, entry);
    h.pushState(next, '', full(url));
    entry = next;
    return entry;
  }
  function select(url, state) {
    entry = state?.festivalKey && state.url === full(url) ? state : create(url);
    if (!state?.festivalKey || state.url !== full(url)) write(entry, url);
    return saved();
  }
  function canReturn(url) {
    return !!(entry?.parentUrl && entry.parentUrl === full(url))
  }
  function restore(p, {focus = false} = {}) {
    if (!p) return false;
    const root = document.documentElement;
    let y = p.y, x = p.x || 0, anchor = null;
    if (p.anchor) {
      const scope = document.getElementById(p.anchor.scope);
      anchor = scope && [...scope.querySelectorAll('a[href]')].filter(a => a.getAttribute('href') === p.anchor.href)[p.anchor.index];
      if (anchor && !anchor.closest('[hidden]')) y = anchor.getBoundingClientRect().top + window.scrollY - p.anchor.offset;
      else anchor = null;
    }
    root.style.scrollBehavior = 'auto';
    window.scrollTo(Math.max(0, x), Math.max(0, y));
    requestAnimationFrame(() => root.style.removeProperty('scroll-behavior'));
    if (anchor && focus) {
      try {
        anchor.focus({preventScroll: true})
      } catch{}
    }
    return true;
  }
  window.festHistory = {initialize, capture, push, select, restore, saved, canReturn};
})();
