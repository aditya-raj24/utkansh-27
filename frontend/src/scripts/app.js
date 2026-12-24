// Basic page interactions, navbar and mystery artist teaser.
(function() {
  'use strict';
  document.documentElement.classList.add('js');
  const nav = document.getElementById('nav'), hero = document.querySelector('.hero'), toggle = document.querySelector('.menu-toggle'), menu = document.getElementById('menu');
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 45);
  onScroll();
  window.addEventListener('scroll', onScroll, {passive: true});
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('open', open)
  });
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', 'false');
    menu.classList.remove('open')
  }));
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        obs.unobserve(e.target)
      }
    }), {threshold: .10});
    document.querySelectorAll('.reveal').forEach(el => obs.observe(el))
  } else {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'))
  }
  const btn = document.getElementById('teaser'), clue = document.getElementById('clue');
  let frame, start, unlocked = false;
  function unlock() {
    unlocked = true;
    cancelAnimationFrame(frame);
    btn.style.setProperty('--progress', '100%');
    btn.setAttribute('aria-expanded', 'true');
    document.getElementById('teaser-label').textContent = 'Teaser unlocked';
    clue.hidden = false;
    document.querySelector('.mystery').classList.add('unlocked')
  }
  function hold(t) {
    if (!start) start = t;
    const p = Math.min(100, (t - start) / 14);
    btn.style.setProperty('--progress', p + '%');
    if (p >= 100) unlock(); else frame = requestAnimationFrame(hold)
  }
  function stop() {
    cancelAnimationFrame(frame);
    start = null;
    if (!unlocked) btn.style.setProperty('--progress', '0%')
  }
  btn.addEventListener('pointerdown', e => {
    if (unlocked || e.button !== 0) return;
    btn.setPointerCapture(e.pointerId);
    start = null;
    frame = requestAnimationFrame(hold)
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => btn.addEventListener(ev, stop));
  btn.addEventListener('click', e => {
    if (e.detail === 0) unlock()
  });
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) {
    btn.addEventListener('click', unlock);
    document.getElementById('teaser-label').textContent = 'Unlock the teaser'
  }
  const guess = document.getElementById('guess'), status = document.getElementById('guess-status');
  try {
    const old = localStorage.getItem('utkansh-demo-guess');
    if (old) {
      guess.value = old;
      status.textContent = 'Your saved prediction: ' + old
    }
  } catch{}
  document.getElementById('guess-form').addEventListener('submit', e => {
    e.preventDefault();
    const value = guess.value.trim();
    if (!value) {
      status.textContent = 'Enter an artist name first.';
      return
    }
    try {
      localStorage.setItem('utkansh-demo-guess', value);
      status.textContent = 'Prediction saved on this device: ' + value + '. No official guess has been submitted.'
    } catch{
      status.textContent = 'Prediction entered: ' + value + '. This browser cannot save it.'
    }
    unlock()
  });
  const dialog = document.getElementById('detail-dialog'), content = document.getElementById('dialog-content');
  const data = {
    mohit: {
      tag: 'UTKANSH 2026 · STAR NIGHT',
      title: 'Mohit Chauhan',
      image: '/assets/mohit.jpg',
      desc: 'The Bollywood playback singer headlined the 2026 Star Night at NIT Jalandhar. The evening also featured a special appearance by Bhupinder Babbal.',
      source: '<a href="https://www.nitj.ac.in/clubs/template.html?id=utkansh" target="_blank" rel="noopener">NIT Jalandhar archive</a> · <a href="https://www.tribuneindia.com/news/jalandhar/mohit-chauhan-bhupinder-babbal-dazzle-nit-students-at-utkansh26/" target="_blank" rel="noopener">The Tribune, event photograph</a> · <a href="https://www.indiatoday.in/entertainment/music/story/mohit-chauhans-new-song-meri-aawaaz-speaks-for-stray-dogs-2843962-2025-12-30" target="_blank" rel="noopener">Cover portrait: India Today / AFP</a>'
    },
    jubin: {
      tag: 'UTKANSH 2025 · STAR NIGHT',
      title: 'Jubin Nautiyal',
      image: '/assets/jubin.jpg',
      desc: 'The acclaimed playback singer brought the 2025 edition to a melodic finale with his live Star Night performance.',
      source: '<a href="https://www.linkedin.com/posts/dr-b-r-ambedkar-national-institute-of-technology-jalandhar-official_the-annual-techno-cultural-fest-utkansh25-activity-7317771014589870081-KTR8" target="_blank" rel="noopener">NIT Jalandhar announcement</a> · <a href="https://timesofindia.indiatimes.com/entertainment/hindi/bollywood/reality-shows-offer-a-platform-but-they-cant-make-you-an-artiste-jubin-nautiyal/articleshow/114507534.cms" target="_blank" rel="noopener">Representative portrait: Times of India</a>'
    },
    culture: {
      tag: 'EVENT CONCEPT',
      title: 'Move.',
      desc: 'Dance battles, music performances, dramatics and the runway. These are example categories inspired by past editions; the 2027 rules, schedule and venues have not been announced.'
    },
    creative: {
      tag: 'EVENT CONCEPT',
      title: 'Create.',
      desc: 'Photography, visual arts, storytelling and literary challenges. This is a sample category preview, not a confirmed event schedule.'
    },
    tech: {
      tag: 'EVENT CONCEPT',
      title: 'Invent.',
      desc: 'Student innovation, technical challenges and team competitions. Official registration details are pending.'
    },
    updates: {
      tag: 'UTKANSH 2027 · CONCEPT',
      title: 'Stay in the loop.',
      desc: 'The official dates, registration and new headliner have not been announced. Registration details will be shared by the festival team.',
      source: '<a class="pill light" href="https://www.utkansh.com/" target="_blank" rel="noopener">Visit official website</a>'
    }
  };
  window.festArtistData = data;
  document.querySelectorAll('[data-modal]').forEach(el => el.addEventListener('click', () => {
    const d = data[el.dataset.modal];
    if (!d) return;
    content.innerHTML = '<div class="eyebrow">' + d.tag + '</div><h2>' + d.title + '</h2>' + (d.image ? '<img class="modal-photo" src="' + d.image + '" alt="' + d.title + '">' : '') + '<p>' + d.desc + '</p>' + (d.source ? '<div class="modal-source">' + d.source + '</div>' : '');
    dialog.showModal()
  }));
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target === dialog) dialog.close()
  });
})();
