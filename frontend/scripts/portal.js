// Public event lists and authenticated club event-management UI.
(() => {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const cats = ['Culture', 'Music', 'Dance', 'Dramatics', 'Fashion', 'Art', 'Photography', 'Literary', 'Technical', 'Other'];
  const assets = {
    Culture: 'culture',
    Music: 'culture',
    Dance: 'culture',
    Dramatics: 'culture',
    Fashion: 'culture',
    Art: 'creative',
    Photography: 'creative',
    Literary: 'creative',
    Technical: 'tech',
    Other: 'creative'
  };
  const fallback = e => '/assets/' + (assets[e.category] || 'creative') + '.webp';
  function validImage(value) {
    if (!value) return '';
    if (/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(value)) return value;
    return link(value)
  }
  function link(s) {
    try {
      const u = new URL(s);
      return ['http:', 'https:'].includes(u.protocol) ? u.href : ''
    } catch{
      return ''
    }
  }
  function imageFor(e) {
    return validImage(e.image) || fallback(e)
  }
  let rail = $('#world-window'), drag = false, dx = 0, initial = 0, moved = false;
  rail.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = true;
    dx = e.clientX;
    initial = rail.scrollLeft;
    moved = false
  });
  window.addEventListener('pointermove', e => {
    if (!drag) return;
    let diff = e.clientX - dx;
    if (Math.abs(diff) > 7) {
      moved = true;
      rail.classList.add('dragging');
      rail.scrollLeft = initial - diff;
      e.preventDefault()
    }
  });
  window.addEventListener('pointerup', () => {
    drag = false;
    rail.classList.remove('dragging');
    setTimeout(() => moved = false, 10)
  });
  const advance = dir => rail.scrollBy({left: dir * (rail.querySelector('.world-card').offsetWidth + 22), behavior: 'smooth'});
  $('#world-next').onclick = () => advance(1);
  $('#world-prev').onclick = () => advance( - 1);
  rail.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      advance(e.key === 'ArrowRight' ? 1 : - 1)
    }
  });
  $$('[data-world]').forEach(b => b.addEventListener('click', e => {
    if (moved) {
      e.preventDefault();
      return
    }
    if (window.festNavigate) window.festNavigate('/events?category=' + encodeURIComponent(b.dataset.world))
  }));
  async function api(path, method = 'GET', body) {
    const res = await fetch(path, {
      method,
      headers: {'Content-Type': 'application/json', 'X-Fest-Request': '1'},
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin'
    });
    let data;
    try {
      data = await res.json()
    } catch{
      throw Error('The server returned an unexpected response.');
    }
    if (!res.ok) throw Error(data.error || 'Request failed.');
    return data
  }
  const placeholders = [
  {
    id: 'cultural-tba',
    title: 'Cultural events',
    category: 'Culture',
    club: '',
    description: 'Event names, rules, schedules and registration will be announced soon.',
    placeholder: true
  },
  {
    id: 'technical-tba',
    title: 'Technical events',
    category: 'Technical',
    club: '',
    description: 'Event names, rules, schedules and registration will be announced soon.',
    placeholder: true
  }
  ];
  let live = [], session = null, managed = [], members = [], editingId = null, poster = '', tab = 'events', portal = $('#portal-dialog'), main = $('#portal-main');
  let publicError = '';
  function dateText(d) {
    if (!d) return 'Date TBA';
    const dt = new Date(d + 'T00:00:00');
    return isNaN(dt) ? d : dt.toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'})
  }
  function listEvents() {
    return [...live, ...placeholders]
  }
  function groupItems(group) {
    const matching = live.filter(e => group === 'technical' ? e.category === 'Technical' : e.category !== 'Technical');
    return matching.length ? matching : [placeholders[group === 'technical' ? 1 : 0]]
  }
  function eventCard(e) {
    const registration = link(e.registration);
    return '<article class="public-card category-event-card' + (e.placeholder ? ' event-pending' : '') + '"><div class="event-card-body"><span class="eyebrow">' + esc(e.placeholder ? e.title : e.category + ' · ' + e.club) + '</span><h4>' + esc(e.placeholder ? 'To Be Announced Soon' : e.title) + '</h4><p class="event-desc">' + esc(e.description) + '</p>' + (e.placeholder ? '' : '<span class="event-open">' + esc(dateText(e.date)) + '</span>') + '<div class="category-actions"><a class="pill" href="/events/' + encodeURIComponent(e.id) + '">More Info</a>' + (registration ? '<a class="pill light" href="' + esc(registration) + '" target="_blank" rel="noopener noreferrer">Register</a>' : '<button type="button" class="pill light register-pending" data-pending="true">Register</button>') + '</div><p class="register-message" role="status" hidden>Registration will open after the event is announced.</p></div></article>'
  }
  function renderEvents() {
    for (const group of ['cultural', 'technical']) {
      const q = $('#' + group + '-search').value.trim().toLowerCase(), items = groupItems(group).filter(e => !q || [e.title, e.club, e.description, e.category].some(v => String(v || '').toLowerCase().includes(q)));
      const count = items.filter(e => !e.placeholder).length;
      $('#' + group + '-count').textContent = q ? count + ' published event' + (count === 1 ? '' : 's') : count ? count + ' published event' + (count === 1 ? '' : 's') : '';
      $('#' + group + '-cards').innerHTML = items.length ? items.map(eventCard).join('') : '<p class="empty-state">No matching events. Try another search.</p>'
    }
    for (const group of ['cultural', 'technical']) $('#' + group + '-source-note').textContent = publicError ? publicError + ' Please check again later.' : live.some(e => group === 'technical' ? e.category === 'Technical' : e.category !== 'Technical') ? 'Event details are provided by the organizing clubs.' : 'Official event details and registration are pending until confirmed.'
  }
  async function refreshPublic() {
    try {
      live = (await api('/api/events')).events || [];
      publicError = ''
    } catch (e) {
      publicError = 'Live event data is unavailable.'
    }
    renderEvents()
  }
  for (const group of ['cultural', 'technical']) $('#' + group + '-search').addEventListener('input', renderEvents);
  $('#main').addEventListener('click', e => {
    const btn = e.target.closest('[data-pending]');
    if (btn) {
      const msg = btn.closest('.category-event-card').querySelector('.register-message');
      msg.hidden = false;
    }
  });
  renderEvents();
  let initialEvents = null;
  function showEvent(e) {
    const area = $('#route-detail');
    if (e?.placeholder) {
      area.innerHTML = '<a class="return-link" href="/events/' + (e.category === 'Technical' ? 'technical' : 'cultural') + '">Back to events</a><div class="eyebrow">' + esc(e.category) + '</div><h2>' + esc(e.title) + '</h2><img class="modal-photo" alt="" src="' + esc(imageFor(e)) + '"><h3>To Be Announced Soon</h3><p>' + esc(e.description) + '</p><p class="photo-note">Registration has not opened.</p>';
      return;
    }
    if (!e) {
      area.innerHTML = '<a class="return-link" href="/events">All events</a><h2>Event not found.</h2><p>This event may have been unpublished.</p>';
      return
    }
    const facts = [
      ['Date', dateText(e.date)],
      ['Time', e.time || 'TBA'],
      ['Venue', e.venue || 'TBA'],
      ['Team size', e.team || 'TBA'],
      ['Entry fee', e.fee || 'TBA'],
      ['Prize pool', e.prize || 'TBA'],
      ['Eligibility', e.eligibility || 'TBA'],
      ['Coordinator', e.contact || 'TBA']
    ];
    area.innerHTML = '<a class="return-link" href="/events/' + (e.category === 'Technical' ? 'technical' : 'cultural') + '">Back to events</a><div class="eyebrow">' + esc(e.category) + ' · ' + esc(e.club) + '</div><h2>' + esc(e.title) + '</h2><img class="modal-photo" alt="" src="' + esc(imageFor(e)) + '"><p class="detail-content">' + esc(e.description) + '</p><div class="detail-facts">' + facts.map(([k, v]) => '<div><span>' + esc(k) + '</span><strong>' + esc(v) + '</strong></div>').join('') + '</div>' + (e.rules ? '<h3>Rules</h3><p class="detail-content">' + esc(e.rules) + '</p>' : '') + '<div class="detail-actions">' + (link(e.rulebook) ? '<a class="pill" href="' + esc(link(e.rulebook)) + '" target="_blank" rel="noopener noreferrer">Rulebook</a>' : '') + (link(e.registration) ? '<a class="pill light" href="' + esc(link(e.registration)) + '" target="_blank" rel="noopener noreferrer">Register now</a>' : '<span class="photo-note">Registration is not open.</span>') + (e.source ? '<a class="pill" href="' + esc(e.source) + '" target="_blank" rel="noopener noreferrer">2026 official event reference</a>' : '') + '</div>'
  }
  function setStatus(msg) {
    const el = $('#portal-status');
    if (el) el.textContent = msg
  }
  async function openPortal() {
    $('#portal-role').textContent = 'Checking account…';
    main.innerHTML = '<h2 id="portal-heading">Club workspace</h2><p>Checking your signed-in account…</p>';
    try {
      session = await api('/api/session');
      $('#portal-role').textContent = session.role === 'admin' ? 'Festival admin' : session.role === 'president' ? 'Club president' : session.role === 'viewer' ? 'Viewer' : 'Guest';
      if (!['admin', 'president'].includes(session.role)) {
        main.innerHTML = '<div class="portal-login"><h2 id="portal-heading">Club president access</h2><p>' + esc(session.role === 'visitor' ? 'Sign in with your ChatGPT account. Presidents must be assigned by the festival administrator.' : 'Your signed-in email has not been assigned to a club. Ask the festival administrator to add your exact sign-in email.') + '</p><a class="pill light" href="/signin-with-chatgpt?return_to=%2Fportal" target="_top">Sign in with ChatGPT</a></div>';
        return
      }
      await loadManaged();
      tab = 'events';
      editingId = null;
      renderPortal()
    } catch (e) {
      main.innerHTML = '<h2 id="portal-heading">Club workspace</h2><p>' + esc(e.message) + '</p><button class="pill" id="retry-portal">Retry</button>';
      $('#retry-portal').onclick = openPortal
    }
  }

  async function loadManaged() {
    managed = (await api('/api/manage/events')).events || [];
    if (session.role === 'admin') members = (await api('/api/members')).members || []
  }
  function renderPortal() {
    const admin = session.role === 'admin';
    main.innerHTML = '<div class="portal-top"><div><h2 id="portal-heading">' + (admin ? 'Festival administration' : esc(session.club) + ' workspace') + '</h2><p>' + esc(session.email) + ' · ' + (admin ? 'Manage clubs and all event cards' : 'Manage events for your assigned club only') + '</p></div><button class="pill light" id="new-event">+ Create event</button></div>' + (admin ? '<div class="portal-tabs"><button data-tab="events" class="' + (tab === 'events' ? 'active' : '') + '">Event cards</button><button data-tab="members" class="' + (tab === 'members' ? 'active' : '') + '">Club presidents</button></div>' : '') + '<div id="portal-work"></div><p class="portal-status" id="portal-status" role="status"></p>';
    $('#new-event').onclick = () => {
      tab = 'events';
      editingId = null;
      renderPortal();
      $('#event-title').focus()
    };
    $$('[data-tab]').forEach(b => b.onclick = () => {
      tab = b.dataset.tab;
      renderPortal()
    });
    tab === 'members' ? renderMembers() : renderManager()
  }
  function renderMembers() {
    const work = $('#portal-work');
    work.innerHTML = '<h3>President assignments</h3><div class="membership-info">Assign a president’s exact ChatGPT sign-in email to a club. No email is sent by this form. The president must sign in with their assigned email.</div><form class="member-form" id="member-form"><label class="field"><span>Club name</span><input name="club" required maxlength="100" placeholder="Music Club"></label><label class="field"><span>President email</span><input type="email" name="email" required maxlength="254" placeholder="president@example.com"></label><button type="submit" class="pill light">Assign president</button></form><div>' + (!members.length ? '<p>No president assignments yet.</p>' : members.map((m, i) => '<div class="member-row"><div><strong>' + esc(m.club) + '</strong><span>' + esc(m.email) + '</span></div><button data-remove-member="' + i + '">Revoke role</button></div>').join('')) + '</div>';
    $('#member-form').onsubmit = async e => {
      e.preventDefault();
      const b = Object.fromEntries(new FormData(e.target));
      try {
        await api('/api/members', 'POST', b);
        await loadManaged();
        renderMembers();
        setStatus('President role assigned. Share the Site with this email if it has not been granted viewer access.')
      } catch (err) {
        setStatus(err.message)
      }
    };
    $$('[data-remove-member]').forEach(b => b.onclick = async() => {
      const m = members[Number(b.dataset.removeMember)];
      if (!m || !confirm('Revoke ' + m.email + '’s president role? Their event cards will remain.')) return;
      try {
        await api('/api/members', 'DELETE', {email: m.email});
        await loadManaged();
        renderMembers();
        setStatus('President role revoked.')
      } catch (err) {
        setStatus(err.message)
      }
    })
  }
  function field(label, name, val, type = 'text', placeholder = '', wide = false, required = false) {
    return '<label class="field ' + (wide ? 'wide' : '') + '"><span>' + esc(label) + (required ? ' (required)' : '') + '</span><input name="' + name + '" ' + (name === 'title' ? 'id="event-title"' : '') + ' type="' + type + '" value="' + esc(val || '') + '" placeholder="' + esc(placeholder) + '" ' + (required ? 'required' : '') + '></label>'
  }
  function area(label, name, val, required = false) {
    return '<label class="field wide"><span>' + esc(label) + (required ? ' (required)' : '') + '</span><textarea name="' + name + '" ' + (required ? 'required' : '') + '>' + esc(val || '') + '</textarea></label>'
  }
  function renderManager() {
    const e = managed.find(x => x.id === editingId) || {}, admin = session.role === 'admin';
    poster = e.image || '';
    const work = $('#portal-work'), drafts = managed.filter(x => x.status === 'draft').length;
    work.innerHTML = '<div class="portal-counts"><span>' + managed.length + ' total events</span><span>' + drafts + ' drafts</span><span>' + (managed.length - drafts) + ' published</span></div><div class="dashboard-columns"><div class="portal-list"><h3>My event cards</h3>' + (!managed.length ? '<p>No events yet. Create your first event.</p>' : managed.map(x => '<button class="manage-card ' + (editingId === x.id ? 'active' : '') + '" data-edit="' + esc(x.id) + '"><strong>' + esc(x.title) + '</strong><small>' + esc(x.club) + ' · ' + esc(x.category) + '</small><span class="status-badge ' + esc(x.status) + '">' + esc(x.status === 'published' ? 'Published' : 'Draft') + '</span></button>').join('')) + '</div><div class="editor"><h3>' + (editingId ? 'Edit event' : 'New event') + '</h3><p>Complete the event details. Save a draft or publish it to the festival directory.</p><form id="event-form"><div class="form-grid">' + field('Event title', 'title', e.title, 'text', 'e.g. Campus Rhythm', true, true) + field('Organizing club', 'club', admin ? (e.club || '') : session.club, 'text', 'Club name', false, true) + '<label class="field"><span>Category (required)</span><select name="category">' + cats.map(c => '<option ' + (c === (e.category || 'Culture') ? 'selected' : '') + '>' + c + '</option>').join('') + '</select></label>' + field('Date', 'date', e.date, 'date') + field('Time', 'time', e.time, 'text', 'e.g. 4:00 PM') + field('Venue', 'venue', e.venue, 'text', 'e.g. Main Auditorium') + field('Team size', 'team', e.team, 'text', 'e.g. 2–4 members') + field('Entry fee', 'fee', e.fee, 'text', 'e.g. ₹100 per team') + field('Prize pool', 'prize', e.prize, 'text', 'e.g. ₹6,000') + field('Eligibility', 'eligibility', e.eligibility, 'text', 'e.g. College students', true) + field('Coordinator/contact (public)', 'contact', e.contact, 'text', 'Official event contact', true) + area('Event description', 'description', e.description, true) + area('Rules & guidelines', 'rules', e.rules) + field('Rulebook URL', 'rulebook', e.rulebook, 'url', 'https://…', true) + field('Registration URL', 'registration', e.registration, 'url', 'https://…', true) + '<label class="field wide"><span>Event poster</span><input id="poster-file" type="file" accept="image/png,image/jpeg,image/webp"><small>Optional. Uploaded poster is compressed and saved with the card.</small><img id="poster-preview" class="form-image ' + (poster ? 'visible' : '') + '" alt="Poster preview" ' + (poster ? 'src="' + esc(validImage(poster)) + '"' : '') + '><button type="button" class="pill small" id="clear-poster">Remove poster</button></label></div><div class="editor-actions"><button type="submit" class="pill" data-save="draft">Save draft</button><button type="submit" class="pill light" data-save="published">' + (editingId && e.status === 'published' ? 'Update published card' : 'Publish event') + '</button>' + (editingId ? '<button type="button" class="pill danger" id="delete-event">Delete event</button>' : '') + '</div></form></div></div>';
    if (!admin) {
      const clubInput = $('#event-form [name=club]');
      clubInput.readOnly = true;
      clubInput.setAttribute('aria-readonly', 'true')
    }
    $$('[data-edit]').forEach(b => b.onclick = () => {
      editingId = b.dataset.edit;
      renderManager()
    });
    $('#clear-poster').onclick = () => {
      poster = '';
      $('#poster-file').value = '';
      $('#poster-preview').removeAttribute('src');
      $('#poster-preview').classList.remove('visible')
    };
    $('#poster-file').onchange = async e => {
      const f = e.target.files[0];
      if (!f) return;
      if (f.size > 10 * 1024 * 1024) {
        setStatus('Poster must be under 10 MB.');
        return
      }
      try {
        const bmp = await createImageBitmap(f), canvas = document.createElement('canvas'), scale = Math.min(1, 850 / Math.max(bmp.width, bmp.height));
        canvas.width = Math.round(bmp.width * scale);
        canvas.height = Math.round(bmp.height * scale);
        canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
        bmp.close();
        let quality = .8;
        let data = canvas.toDataURL('image/webp', quality);
        while (data.length > 200000 && quality > .2) {
          quality -= .1;
          data = canvas.toDataURL('image/webp', quality)
        }
        if (data.length > 200000) throw Error('Poster is too detailed to compress. Try a smaller image.');
        poster = data;
        $('#poster-preview').src = poster;
        $('#poster-preview').classList.add('visible');
        setStatus('Poster ready to save.')
      } catch (err) {
        setStatus(err.message || 'Unable to load poster.')
      }
    }
    $('#event-form').onsubmit = async ev => {
      ev.preventDefault();
      const values = Object.fromEntries(new FormData(ev.target));
      values.status = ev.submitter?.dataset.save || 'draft';
      values.image = poster;
      const target = editingId ? '/api/manage/events/' + editingId : '/api/manage/events';
      const buttons = [...ev.target.querySelectorAll('button[type=submit]')];
      buttons.forEach(b => b.disabled = true);
      setStatus('Saving…');
      try {
        const result = await api(target, editingId ? 'PUT' : 'POST', values);
        editingId = result.id;
        await loadManaged();
        renderManager();
        await refreshPublic();
        setStatus(values.status === 'published' ? 'Published. Your event is visible in the public event directory.' : 'Draft saved. It will stay hidden from the public directory.')
      } catch (err) {
        setStatus(err.message);
        buttons.forEach(b => b.disabled = false)
      }
    };
    if ($('#delete-event')) $('#delete-event').onclick = async() => {
      if (!confirm('Delete this event card? This cannot be undone.')) return;
      try {
        await api('/api/manage/events/' + editingId, 'DELETE');
        editingId = null;
        await loadManaged();
        renderManager();
        await refreshPublic();
        setStatus('Event deleted.')
      } catch (err) {
        setStatus(err.message)
      }
    }
  }
  window.festPortal = {
    open: openPortal,
    events: async ({filters} = {}) => {
      for (const group of ['cultural', 'technical']) $('#' + group + '-search').value = filters?.[group] || '';
      renderEvents();
      if (!initialEvents) initialEvents = refreshPublic(). finally(() => {
        initialEvents = null
      });
      await initialEvents;
    },
    detail: async id => {
      const area = $('#route-detail');
      area.innerHTML = '<a class="return-link" href="/events">All events</a><p>Loading event…</p>';
      const p = placeholders.find(e => e.id === id);
      if (p) {
        showEvent(p);
        return
      }
      await refreshPublic();
      if (location.pathname === '/events/' + encodeURIComponent(id)) showEvent(listEvents().find(e => e.id === id))
    }
  };
})();
