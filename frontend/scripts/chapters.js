// SVG scene factories used by the page and section transitions.
/* Small, original vector scenes; only the active chapter is mounted.
   Motion is entirely CSS, with no rendering loop or animation dependency. */
(() => {
  'use strict';
  const palette = ['#f4b94f', '#ed635c', '#db79ac', '#43b4a2', '#a995ee', '#ffda91'];
  // Match the current viewport and input capability, not a brittle OS/user-agent list.
  const lightweight = () => !!(document.documentElement?.classList?.contains('motion-lite') || window.matchMedia?.('(max-width: 600px), (pointer: coarse)')?.matches);
  const range = (n, fn) => Array.from({length: n}, (_, i) => fn(i)).join('');
  const svg = (content, cls = '') => '<svg class="chapter-art ' + cls + '" viewBox="0 0 720 480" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">' + content + '</svg>';
  const radial = (id, color) => '<radialGradient id="' + id + '"><stop stop-color="' + color + '" stop-opacity=".7"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></radialGradient>';
  const corners = () => '<path d="M62 104V62H104 M616 62H658V104 M658 376V418H616 M104 418H62V376" fill="none" stroke="#e6b97b" stroke-width="1.4" opacity=".55"/>';
  function colour() {
    const clouds = range(6, i => {
      const angle = i * Math.PI / 3, x = 360 + Math.cos(angle) * 130, y = 240 + Math.sin(angle) * 125;
      return '<g class="powder-plume" style="--angle:' + i * 60 + 'deg;--delay:' + i * 55 + 'ms"><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="148" fill="url(#powder' + i + ')"/>' + range(lightweight() ? 12 : 26, j => {
        const a = j * 2.399 + i, r = 16 + (j * 43 % 117), cx = x + Math.cos(a) * r, cy = y + Math.sin(a) * r;
        return '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (1 + (j * 7 % 7.7)).toFixed(1) + '" fill="' + palette[i] + '" opacity="' + (.22 + (j % 6) * .13) + '"/>'
      }) + '</g>'
    });
    return svg('<defs>' + range(6, i => radial('powder' + i, palette[i])) + '</defs><g class="powder-bloom">' + clouds + '</g><circle class="powder-core" cx="360" cy="240" r="41" fill="#fff1bf"/><g class="powder-orbit" fill="none" stroke="#f9d39a"><circle cx="360" cy="240" r="95" opacity=".6"/><circle cx="360" cy="240" r="205" stroke-dasharray="1 14" stroke-width="3"/></g>');
  }
  function phulkari() {
    const tile = (x, y, i) => '<g transform="translate(' + x + ' ' + y + ')" style="--delay:' + ((i % 9) * 55) + 'ms" class="embroidered-tile"><path d="M0 -51 51 0 0 51 -51 0Z" fill="' + palette[i % 6] + '" fill-opacity=".09" stroke="' + palette[i % 6] + '" stroke-width="2"/>' + range(4, k => '<path transform="rotate(' + k * 90 + ')" d="M0 -38 13 -16 0 -2 -13 -16Z M0 -34V-8 M-7 -22 0 -15 7 -22" fill="none" stroke="' + palette[(i + k) % 6] + '" stroke-width="2.5" stroke-linecap="round"/>') + '<circle r="4" fill="#ffe5aa"/></g>';
    return svg('<g class="embroidery-grid">' + range(35, i => tile(72 + (i % 7) * 96, 48 + Math.floor(i / 7) * 96, i)) + '</g><g transform="translate(360 240)"><g class="embroidery-emblem"><path d="M0 -114 114 0 0 114 -114 0Z" fill="#381a32" stroke="#ffd994" stroke-width="2"/><path d="M0 -98 98 0 0 98 -98 0Z" fill="none" stroke="#f0b675" stroke-dasharray="2 6" stroke-width="3"/>' + range(8, i => '<path transform="rotate(' + i * 45 + ')" d="M0 -83 17 -35 0 -10 -17 -35Z M0 -73V-20" fill="' + palette[i % 6] + '" fill-opacity=".8" stroke="#ffdfa5" stroke-width="1.5"/>') + '<circle r="10" fill="#ffdda1"/></g></g>');
  }
  function dhol() {
    return svg('<defs><linearGradient id="drum" x2="0" y2="1"><stop stop-color="#e8a657"/><stop offset=".53" stop-color="#9d4a37"/><stop offset="1" stop-color="#57263a"/></linearGradient><linearGradient id="skin"><stop stop-color="#fff0c4"/><stop offset="1" stop-color="#c99865"/></linearGradient></defs>' + corners() + '<g class="beat-rings" fill="none" stroke="#ecbc77">' + range(4, i => '<ellipse class="beat-ring" style="--delay:' + i * 160 + 'ms" cx="360" cy="240" rx="' + (160 + i * 30) + '" ry="' + (95 + i * 22) + '" stroke-width="2" opacity=".7"/>') + '</g><g class="drum"><g transform="translate(360 240) rotate(-13)"><path d="M-137 -77Q0 -113 137 -77V77Q0 113 -137 77Z" fill="url(#drum)" stroke="#f8cf88" stroke-width="4"/><path d="M-130 -66L130 66M-130 66L130 -66M-130 0H130M-75 -92V92M75 -92V92" stroke="#ffddab" stroke-width="2.5" fill="none" opacity=".8"/><ellipse cx="-136" rx="35" ry="80" fill="url(#skin)" stroke="#f8cd87" stroke-width="8"/><ellipse cx="136" rx="35" ry="80" fill="url(#skin)" stroke="#f8cd87" stroke-width="8"/><ellipse cx="-136" rx="23" ry="63" fill="none" stroke="#85513d" stroke-width="2"/><ellipse cx="136" rx="23" ry="63" fill="none" stroke="#85513d" stroke-width="2"/>' + range(10, i => '<path d="M' + ( - 95 + i * 21) + ' 85v' + (35 + i % 3 * 7) + 'l-6 7h12l-6-7" fill="' + palette[i % 6] + '" stroke="' + palette[i % 6] + '" stroke-width="3" stroke-linecap="round"/>') + '</g></g><g class="drum-sticks" stroke="#f9dca4" stroke-width="7" stroke-linecap="round"><path class="stick-left" d="M168 110 227 171"/><path class="stick-right" d="M551 115 504 191"/></g><g fill="#f8d387">' + range(12, i => '<circle class="rhythm-spark" style="--delay:' + i * 45 + 'ms" cx="' + (360 + Math.cos(i * Math.PI / 6) * 238).toFixed(1) + '" cy="' + (240 + Math.sin(i * Math.PI / 6) * 165).toFixed(1) + '" r="' + (2 + i % 4) + '"/>') + '</g>');
  }
  function circuit() {
    const petals = range(12, i => '<path transform="rotate(' + i * 30 + ' 360 240)" d="M360 115Q418 158 360 220Q302 158 360 115Z" fill="#e8b46d20" stroke="#f4c88b" stroke-width="2"/>');
    const wires = range(12, i => {
      const a = i * Math.PI / 6, x = 360 + Math.cos(a) * 260, y = 240 + Math.sin(a) * 170, bx = 360 + Math.cos(a) * 148, by = 240 + Math.sin(a) * 110;
      return '<g><path class="circuit-wire" pathLength="100" style="--delay:' + i * 40 + 'ms" d="M360 240L' + bx.toFixed(1) + ' ' + by.toFixed(1) + 'H' + x.toFixed(1) + 'V' + y.toFixed(1) + '" fill="none" stroke="' + (i % 2 ? '#eac47d' : '#64d9c7') + '" stroke-width="2.8"/><circle class="circuit-node" style="--delay:' + i * 40 + 'ms" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="6" fill="#adfff0" stroke="#48aa9b" stroke-width="3"/></g>'
    });
    return svg(corners() + '<g class="tech-motif">' + petals + '<circle cx="360" cy="240" r="124" fill="none" stroke="#e7b77b" stroke-dasharray="2 5"/><circle cx="360" cy="240" r="38" fill="#b47850" stroke="#ffe1a7" stroke-width="3"/></g><g class="tech-network">' + wires + '<g class="chip"><rect x="321" y="201" width="78" height="78" rx="12" fill="#173e40" stroke="#9df7e2" stroke-width="2"/><rect x="338" y="218" width="44" height="44" rx="4" fill="#41978b" stroke="#d1fff0" stroke-width="2"/>' + range(5, i => '<path d="M' + (333 + i * 13) + ' 190v11 M' + (333 + i * 13) + ' 279v11 M310 ' + (213 + i * 13) + 'h11 M399 ' + (213 + i * 13) + 'h11" stroke="#9cf4dc" stroke-width="3"/>') + '</g></g>');
  }
  function spotlight() {
    return svg('<defs><linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffe5b0" stop-opacity=".9"/><stop offset="1" stop-color="#ffe4a5" stop-opacity=".04"/></linearGradient><linearGradient id="mic" x2="1" y2="1"><stop stop-color="#fff0bd"/><stop offset=".5" stop-color="#ba823b"/><stop offset="1" stop-color="#f5cc8b"/></linearGradient></defs><ellipse cx="360" cy="401" rx="225" ry="29" fill="#d69b6333"/><g class="spot-beam left"><path d="M185 0H223L506 402H106Z" fill="url(#beam)"/></g><g class="spot-beam right"><path d="M497 0H535L614 402H214Z" fill="url(#beam)"/></g><g class="spot-beam centre"><path d="M342 0H378L480 402H240Z" fill="url(#beam)"/></g><g transform="translate(360 222)"><g class="rising-mic"><ellipse cy="165" rx="100" ry="15" fill="#db9d5f" fill-opacity=".5"/><path d="M0 57V159M-49 159H49" stroke="url(#mic)" stroke-width="8" stroke-linecap="round"/><rect x="-43" y="-108" width="86" height="142" rx="43" fill="url(#mic)" stroke="#ffe8b8" stroke-width="2"/>' + range(9, i => '<path d="M-31 ' + ( - 89 + i * 11) + 'H31" stroke="#402738" stroke-width="2.4" opacity=".8"/>') + '<path d="M-61 -12V8a61 61 0 0 0 122 0v-20" fill="none" stroke="#ffdf9d" stroke-width="6" stroke-linecap="round"/></g></g><g fill="#f9dba6">' + range(15, i => '<circle class="rhythm-spark" style="--delay:' + i * 50 + 'ms" r="' + (1 + i % 3) + '" cx="' + (82 + i * 41 % 560) + '" cy="' + (54 + i * 53 % 320) + '"/>') + '</g>');
  }
  const arch = 'M138 442V203Q138 151 187 136Q178 100 235 85Q250 45 300 39Q360 -4 420 39Q470 45 485 85Q542 100 533 136Q582 151 582 203V442Z';
  function jharokha() {
    return svg('<defs><pattern id="jaali" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M0 12.5 12.5 0 25 12.5 12.5 25Z" fill="none" stroke="#d4a16c" stroke-width="1" opacity=".35"/></pattern></defs><path d="M0 0H720V480H0Z" fill="url(#jaali)" opacity=".32"/>' + range(4, i => '<g class="journey-arch" style="--delay:' + i * 230 + 'ms;--size:' + (1 - i * .16) + '"><path d="' + arch + '" fill="#211225" fill-opacity=".83" stroke="#b87e52" stroke-width="21"/><path d="' + arch + '" fill="none" stroke="#f3c986" stroke-width="2.5"/><path d="' + arch + '" transform="translate(18 12) scale(.95)" fill="none" stroke="#e2a269" stroke-width="2" stroke-dasharray="1 7"/><path d="M128 442H592M141 414H579" stroke="#f4c390" stroke-width="6"/><g fill="#e0a56c">' + range(10, j => '<path d="M' + (150 + j * 46) + ' 435l8-13 8 13-8 13Z"/>') + '</g></g>') + '<g class="welcome-light"><circle cx="360" cy="215" r="52" fill="#efb65d" opacity=".14"/><path d="M340 238Q360 219 380 238Q373 250 360 250Q347 250 340 238Z M360 233Q343 217 360 193Q377 217 360 233Z" fill="#ffe0a3"/></g>');
  }
  function threads() {
    const paths = range(12, i => {
      let a = i * Math.PI / 6, x = 360 + Math.cos(a) * 370, y = 240 + Math.sin(a) * 260, cx = 360 + Math.cos(a + .9) * 210, cy = 240 + Math.sin(a + .9) * 143, ex = 360 + Math.cos(a + 2) * 54, ey = 240 + Math.sin(a + 2) * 54;
      return '<path class="unity-thread" style="--delay:' + i * 36 + 'ms" pathLength="100" d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1) + 'Q360 240 360 240" stroke="' + palette[i % 6] + '" fill="none" stroke-width="' + (3 + i % 3 * 2) + '" stroke-linecap="round"/>'
    });
    return svg(corners() + '<g class="unity-weave">' + paths + '</g><g class="unity-knot"><circle cx="360" cy="240" r="82" fill="#29172d" stroke="#f4bd7f" stroke-width="2"/>' + range(8, i => '<ellipse transform="rotate(' + i * 45 + ' 360 240)" cx="360" cy="213" rx="20" ry="36" fill="none" stroke="' + palette[i % 6] + '" stroke-width="3"/>') + '<circle cx="360" cy="240" r="16" fill="#f4c77c"/></g>');
  }
  function storybook() {
    return '<div class="story-scene"><div class="book-shadow"></div><div class="heritage-book"><div class="book-left"><div class="book-border"><span>UTKANSH</span><div class="book-illustration"></div><small>Colours to Culture</small></div></div><div class="book-right"><div class="book-border"><div class="book-art"></div><span>Our story</span><i></i><i></i><i></i></div></div><div class="book-cover"><div class="book-cover-front"><div class="book-border"><div class="book-rosette"></div><span>UTKANSH</span><small>Colours to Culture</small></div></div><div class="book-cover-back"><div class="book-border"><span>UTKANSH</span><div class="book-illustration"></div><small>Colours to Culture</small></div></div></div></div></div>';
  }
  const scenes = {colour, phulkari, dhol, circuit, spotlight, jharokha, threads, storybook};
  const chapters = {
    entry: 'colour',
    home: 'colour',
    experience: 'colour',
    events: 'phulkari',
    'cultural-events': 'dhol',
    'technical-events': 'circuit',
    'event-detail': 'phulkari',
    proshows: 'spotlight',
    'artist-detail': 'spotlight',
    accommodation: 'jharokha',
    team: 'threads',
    about: 'storybook',
    updates: 'phulkari',
    portal: 'phulkari'
  };
  const container = document.querySelector('#chapter-transition');
  function begin(key, label) {
    const scene = chapters[key] || 'colour';
    container.dataset.chapter = scene;
    container.querySelector('.chapter-visual').innerHTML = scenes[scene]();
    container.querySelector('.chapter-label').textContent = label;
    container.classList.remove('is-revealing');
    container.hidden = false;
  }
  function end() {
    container.hidden = true;
    container.classList.remove('is-revealing');
    container.querySelector('.chapter-visual').replaceChildren();
    delete container.dataset.chapter
  }
  window.festChapters = {
    begin,
    reveal: () => container.classList.add('is-revealing'),
    end,
    storybook,
    scene: key => scenes[key]?.() || ""
  };
})();
