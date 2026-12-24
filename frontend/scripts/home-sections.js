/* Replay each Home section when it enters the viewport from either direction.
   A short, noninteractive scene is mounted only while active. The observer
   re-arms on exit; no scroll-jacking, timers in idle sections or looping overlays. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), media = matchMedia('(prefers-reduced-motion: reduce)');
  const DURATION = 2550, REVEAL = 1720;
  const definitions = [
    ['#home', 'colour-accent', 'colour'],
    ['.about-poster', 'storybook', 'storybook'],
    ['#mega-nights', 'nights', 'spotlight'],
    ['.ticker', 'festival-ticker', 'ticker'],
    ['#artist-trail', 'legacy', 'legacy'],
    ['#sponsor-ribbon', 'partners', 'partners'],
    ['#about', 'farewell', 'threads']
  ];
  let enabled = false, frame = 0;
  const records = definitions.map(([selector, name, scene]) => ({
    el: $(selector),
    name,
    scene,
    armed: true,
    active: false,
    panel: null,
    startTimer: 0,
    endTimer: 0
  })).filter(r => r.el);
  for (const r of records) r.el.dataset.homeMotion = r.name;
  function legacyScene() {
    return '<svg class="chapter-art legacy-vector" viewBox="0 0 720 480" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g class="legacy-film"><rect x="110" y="112" width="500" height="245" rx="22" fill="#301a32" stroke="#ecc184" stroke-width="3"/>' + Array.from({length: 12}, (_, i) => '<rect x="' + (126 + i * 40) + '" y="125" width="23" height="11" rx="3" fill="#d8a36f"/><rect x="' + (126 + i * 40) + '" y="333" width="23" height="11" rx="3" fill="#d8a36f"/>').join('') + '<g class="legacy-record left"><circle cx="253" cy="235" r="74" fill="#5e334b" stroke="#e8be83" stroke-width="3"/><circle cx="253" cy="235" r="58" fill="none" stroke="#dfac7866"/><circle cx="253" cy="235" r="40" fill="none" stroke="#dfac7899"/><circle cx="253" cy="235" r="19" fill="#e8b56e"/><circle cx="253" cy="235" r="5" fill="#3f2139"/></g><g class="legacy-record right"><circle cx="467" cy="235" r="74" fill="#5e334b" stroke="#e8be83" stroke-width="3"/><circle cx="467" cy="235" r="58" fill="none" stroke="#dfac7866"/><circle cx="467" cy="235" r="40" fill="none" stroke="#dfac7899"/><circle cx="467" cy="235" r="19" fill="#e8b56e"/><circle cx="467" cy="235" r="5" fill="#3f2139"/></g></g><path class="legacy-line" d="M253 311V383Q253 400 270 400H350Q360 400 360 410 M467 311V383Q467 400 450 400H370Q360 400 360 410" stroke="#f4ce8e" stroke-width="3" fill="none" pathLength="100" stroke-dasharray="100"/><g class="legacy-star"><path d="M360 381 374 403 399 408 381 425 385 450 360 438 335 450 339 425 321 408 346 403Z" fill="#f3bd72" stroke="#ffe6bd" stroke-width="2"/></g></svg>';
  }
  // Compact full-width illustrations for short sections (the marquee and
  // sponsor strip). Their geometry scales with the section instead of covering
  // other content or expanding the page height.
  function ribbonScene(partners) {
    const items = Array.from({length: 9}, (_, i) => {
      const x = 60 + i * 75, colour = ['#f7c675', '#c57a95', '#75c9b6'][i % 3];
      return partners ? '<g class="ribbon-bead" style="--bead-delay:' + i * 85 + 'ms"><path d="M' + x + ' 12l25 25-25 25-25-25Z" fill="' + colour + '" fill-opacity=".3" stroke="' + colour + '" stroke-width="2"/><path d="M' + (x - 12) + ' 37l8-8 8 8 8-8" stroke="#ffe3ac" stroke-width="2" fill="none"/></g>' : '<g class="ribbon-bead" style="--bead-delay:' + i * 85 + 'ms"><path d="M' + (x - 25) + ' 37h12l8-21 13 42 8-21h12" fill="none" stroke="' + colour + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>';
    }).join('');
    return '<svg class="home-ribbon-vector" viewBox="0 0 720 74" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path class="ribbon-core" d="M24 37H696" stroke="#dcb37c" stroke-width="1" opacity=".7" pathLength="100" stroke-dasharray="100"/>' + items + '</svg>';
  }
  function artwork(key) {
    return key === 'legacy' ? legacyScene() : key === 'ticker' ? ribbonScene(false) : key === 'partners' ? ribbonScene(true) : window.festChapters.scene(key);
  }
  function inView(r) {
    const b = r.el.getBoundingClientRect(), height = window.innerHeight;
    // A band inside the viewport prevents tiny edge intersections and replays
    // immediately when the same section returns after scrolling up or down.
    return !r.el.closest('[hidden]') && b.height > 0 && b.bottom > height * .12 && b.top < height * .88;
  }
  function movePanel(r) {
    if (!r.panel) return;
    const rect = r.el.getBoundingClientRect(), art = r.panel.querySelector('.home-scene-art'), h = art.offsetHeight;
    // The outer cover fills the ENTIRE section. Only its artwork follows
    // the visible portion so an upward entry also has an immediate visual.
    const top = Math.max(0, Math.min(Math.max(0, rect.height - h), window.innerHeight * .48 - rect.top - h / 2));
    art.style.transform = 'translateY(' + Math.round(top) + 'px)';
  }
  function stop(r, {rearm = false} = {}) {
    clearTimeout(r.startTimer);
    clearTimeout(r.endTimer);
    r.active = false;
    // Reveal content in the same frame as removing the opaque cover. It is
    // never visible underneath a fading cover during the animation interval.
    r.el.classList.remove('section-motion-active', 'section-motion-reveal');
    r.el.removeAttribute('aria-busy');
    if (r.panel) {
      if (r.panel.id === 'about-storybook') {
        r.panel.hidden = true;
        r.panel.replaceChildren();
      } else r.panel.remove();
      r.panel = null
    }
    if (rearm) r.armed = true;
  }
  function start(r) {
    r.armed = false;
    // Don't hide a currently keyboard-focused link or ignore reduced motion.
    if (r.el.contains(document.activeElement) && document.activeElement !== document.body) return;
    if (r.name === 'partners' && document.body.classList.contains('sponsor-paused')) return;
    const panel = r.scene === 'storybook' ? $('#about-storybook') : document.createElement('div');
    panel.className = 'home-scene home-scene-' + r.scene;
    panel.setAttribute('aria-hidden', 'true');
    panel.innerHTML = '<div class="home-scene-art"><div class="home-scene-inner">' + artwork(r.scene) + '</div></div>';
    if (!panel.parentElement) r.el.appendChild(panel);
    panel.hidden = false;
    r.panel = panel;
    r.active = true;
    r.el.setAttribute('aria-busy', 'true');
    r.el.classList.add('section-motion-active');
    movePanel(r);
    // Fade ONLY the decorative art in the last 830ms. The solid section
    // cover and hidden contents remain until the full 2.55s finishes.
    r.startTimer = setTimeout(() => r.el.classList.add('section-motion-reveal'), REVEAL);
    r.endTimer = setTimeout(() => stop(r), DURATION);
  }
  function scan() {
    frame = 0;
    if (!enabled || media.matches || document.hidden) return;
    for (const r of records) {
      if (inView(r)) {
        if (r.armed) start(r); else if (r.active) movePanel(r)
      }
      else if (!r.armed || r.active) stop(r, {rearm: true});
    }
  }
  function schedule() {
    if (enabled && !frame) frame = requestAnimationFrame(scan)
  }
  // IntersectionObserver when available; scroll/resize is also a lightweight
  // fallback and keeps an active panel in the visible slice of a tall section.
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(schedule, {rootMargin: '-12% 0px -12% 0px', threshold: 0}) : null;
  records.forEach(r => observer?.observe(r.el));
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule, {passive: true});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) records.forEach(r => stop(r, {rearm: true})); else schedule()
  });
  const onPreference = () => {
    if (media.matches) records.forEach(r => stop(r, {rearm: true})); else schedule()
  };
  if (media.addEventListener) media.addEventListener('change', onPreference); else media.addListener?.(onPreference);
  function sync({active, skipVisible = false}) {
    enabled = active;
    if (!enabled) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      records.forEach(r => stop(r, {rearm: true}));
      return
    }
    // The opening portal/page transition already revealed the hero; avoid a
    // second loading sequence on arrival. It replays on a later scroll return.
    if (skipVisible) records.forEach(r => {
      stop(r, {rearm: true});
      if (inView(r)) r.armed = false
    });
    else records.forEach(r => {
      if (r.name === 'colour-accent' && inView(r)) r.armed = false
    });
    schedule();
  }
  window.festHomeMotion = {sync, duration: DURATION};
})();
