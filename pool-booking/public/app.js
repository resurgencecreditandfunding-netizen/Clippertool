/* Landing page logic: questionnaire, photo compression, scheduler, tracking.
   No framework, so the page stays fast on phones and in the Facebook in-app browser. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SITE = window.SITE || {};
  var STORE = 'rv-q-v1';
  var sticky = document.getElementById('sticky'), stickyOff = false;
  var STEPS = ['month', 'option', 'spa', 'condition', 'zip', 'photos', 'contact', 'path'];
  var PRICES = SITE.prices || { base: {}, spa: {} };
  var OPTION_NAME = { resurface: 'Resurfacing only', resurface_tile: 'Resurfacing plus new tile' };
  function usd(n) { return '$' + Number(n).toLocaleString('en-US'); }
  var MONTH_LABEL = { '2027-01': 'January', '2027-02': 'February', '2027-03': 'March' };

  // ---------- Attribution (UTM + fbclid), last non-empty touch wins ----------
  var utm = (function () {
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem('rv-utm') || '{}'); } catch (e) {}
    var p = new URLSearchParams(location.search), fresh = {}, any = false;
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'].forEach(function (k) {
      var v = p.get(k); if (v) { fresh[k] = v.slice(0, 300); any = true; }
    });
    if (any) {
      fresh.landing_url = location.href.slice(0, 300);
      fresh.referrer = (document.referrer || '').slice(0, 300);
      if (fresh.fbclid) fresh.fbclidAt = Date.now();
      saved = fresh;
      try { localStorage.setItem('rv-utm', JSON.stringify(saved)); } catch (e) {}
    }
    return saved;
  })();

  function cookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : undefined;
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }

  // ---------- Meta Pixel (loaded after the page is interactive) ----------
  var pixelOn = Boolean(SITE.pixelId);
  function track(name, data, eventId) { if (pixelOn) window.fbq('track', name, data || {}, { eventID: eventId }); }
  if (pixelOn) {
    window.fbq('init', SITE.pixelId);
    window.fbq('track', 'PageView');
    var loadPixel = function () {
      var s = document.createElement('script'); s.async = true;
      s.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(s);
    };
    if (document.readyState === 'complete') setTimeout(loadPixel, 0);
    else window.addEventListener('load', function () { setTimeout(loadPixel, 0); });
  }
  // ViewContent on page load: Pixel and Conversions API share one event id.
  var vcId = 'vc.' + uid();
  track('ViewContent', { content_name: 'Quartz resurfacing offer' }, vcId);
  post('/api/track', { event: 'ViewContent', eventId: vcId, pageUrl: location.href, fbp: cookie('_fbp'), fbc: cookie('_fbc') })
    .catch(function () {});

  function post(url, body) {
    return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.message || 'Request failed'); e.data = j; e.status = r.status; throw e; } return j; }); });
  }

  // ---------- State ----------
  var state = load() || { step: 0, a: {}, photos: [] };
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (s && Date.now() - (s.at || 0) < 7 * 864e5) return s;
    } catch (e) {}
    return null;
  }
  function save() {
    state.at = Date.now();
    var copy = JSON.parse(JSON.stringify(state));
    copy.photos = (state.photos || []).filter(function (p) { return p.key; }).map(function (p) { return { key: p.key }; });
    try { localStorage.setItem(STORE, JSON.stringify(copy)); } catch (e) {}
  }

  // ---------- Step navigation ----------
  var q = $('#q');
  function visibleSteps() {
    return state.a.inArea === false ? STEPS.filter(function (s) { return s !== 'path'; }) : STEPS;
  }
  function show(i) {
    var steps = visibleSteps();
    state.step = Math.max(0, Math.min(i, steps.length - 1));
    var name = steps[state.step];
    $$('.step', q).forEach(function (el) { el.classList.toggle('on', el.getAttribute('data-step') === name); });
    $('#bar').style.width = Math.round((state.step / steps.length) * 100) + '%';
    $('#count').textContent = 'Step ' + (state.step + 1) + ' of ' + steps.length;
    $('#back').hidden = state.step === 0;
    if (name === 'contact') $('#contactNext').textContent = state.a.inArea === false ? 'Send my details' : 'Next';
    save();
  }
  function next() { show(state.step + 1); scrollToQ(); }
  function scrollToQ() {
    var r = q.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.4) q.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#back').addEventListener('click', function () { show(state.step - 1); });

  // Single-choice steps advance on tap.
  $$('.opts[data-name]').forEach(function (group) {
    var name = group.getAttribute('data-name');
    $$('.opt', group).forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.a[name] = btn.getAttribute('data-value');
        markPressed(group);
        setTimeout(next, 120);
      });
    });
  });
  function markPressed(group) {
    var name = group.getAttribute('data-name');
    $$('.opt', group).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-value') === state.a[name])); });
  }

  // ---------- Finish and tile picker ----------
  var mock = $('#mock');
  function withTile() { return state.a.option === 'resurface_tile'; }
  function paint(el, btn, plainClass) {
    var img = btn && btn.getAttribute('data-img');
    el.style.setProperty('--c', btn ? btn.getAttribute('data-c') : '');
    el.style.backgroundImage = img ? 'url(' + img + ')' : '';
    el.classList.toggle(plainClass, Boolean(btn) && !img);
    el.classList.toggle('img', Boolean(img));
  }
  function pickedBtn(kind) { return state.a[kind] ? $('[data-' + kind + '="' + state.a[kind] + '"]') : null; }
  function setupFinish() {
    var t = withTile();
    if (!t) { delete state.a.tile; delete state.a.tile2; }
    $('#finishTitle').textContent = t ? 'Pick your finish and tile' : 'Pick your finish';
    $('#tilePick').hidden = !t;
    renderFinish();
  }
  function renderFinish() {
    var f = pickedBtn('finish'), t = withTile() ? pickedBtn('tile') : null;
    $$('[data-finish]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === f)); });
    $$('[data-tile]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); });
    // A saved pick from the hidden part of the list opens it.
    if (t && t.parentNode.hidden) { t.parentNode.hidden = false; var mb = $('[data-more="' + t.parentNode.id + '"]'); if (mb) mb.hidden = true; }
    paint($('#mkFinish'), f, 'sp');
    paint($('#mkTile'), t, 'sq');
    $('#mkTile').classList.toggle('on', withTile());
    $('#mkTile').classList.toggle('glass', Boolean(t && t.getAttribute('data-glass')));
    // Second choice: any tile but the first pick.
    if (state.a.tile2 && state.a.tile2 === state.a.tile) delete state.a.tile2;
    $('#tile2Box').hidden = !t;
    $$('#tile2 option').forEach(function (o) { o.disabled = Boolean(o.value) && o.value === state.a.tile; });
    $('#tile2').value = state.a.tile2 || '';
    var parts = [];
    if (f) parts.push(f.getAttribute('data-label'));
    if (t) parts.push(t.getAttribute('data-label'));
    $('#mkLabel').textContent = parts.length ? parts.join(' with ') : 'Tap a color to see it';
    var need = !f ? 'Pick a finish' : withTile() && !t ? 'Pick a tile' : '';
    $('#finishNext').disabled = Boolean(need);
    $('#finishNext').textContent = need || 'Next: see my price';
  }
  $$('[data-finish]').forEach(function (b) {
    b.addEventListener('click', function () { state.a.finish = b.getAttribute('data-finish'); renderFinish(); save(); });
  });
  $$('[data-tile]').forEach(function (b) {
    b.addEventListener('click', function () { state.a.tile = b.getAttribute('data-tile'); renderFinish(); save(); });
  });
  $('#tile2').addEventListener('change', function () {
    if (this.value) state.a.tile2 = this.value; else delete state.a.tile2;
    save();
  });
  $$('.mk-v').forEach(function (b) {
    b.addEventListener('click', function () {
      var dry = b.getAttribute('data-view') === 'dry';
      mock.classList.toggle('dry', dry);
      $$('.mk-v').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    });
  });
  $$('.mk-all').forEach(function (b) {
    b.addEventListener('click', function () { $('#' + b.getAttribute('data-more')).hidden = false; b.hidden = true; });
  });
  $('#finishNext').addEventListener('click', function () { openSummary(); });

  // ZIP
  var zipChecked = null;
  $('#zip').addEventListener('input', function () {
    this.value = this.value.replace(/\D/g, '').slice(0, 5);
    $('#zipOut').hidden = true; zipChecked = null; $('#zipNext').textContent = 'Next';
  });
  $('#zipNext').addEventListener('click', function () {
    var z = $('#zip').value;
    if (!/^\d{5}$/.test(z)) { $('#zipErr').textContent = 'Enter your 5-digit ZIP code.'; return; }
    $('#zipErr').textContent = '';
    if (zipChecked === z) { next(); return; }
    var btn = this; btn.disabled = true;
    fetch('/api/zip/' + z).then(function (r) { return r.json(); }).then(function (j) {
      state.a.zip = z; state.a.inArea = Boolean(j.inArea); zipChecked = z;
      if (j.inArea) next();
      else { $('#zipOut').hidden = false; btn.textContent = 'Continue'; save(); }
    }).catch(function () { $('#zipErr').textContent = 'Check your connection and try again.'; })
      .then(function () { btn.disabled = false; });
  });

  // ---------- Photos ----------
  // Photo decoding and compression live in /photos.js (shared with the website forms).
  var toJpeg = window.RevivePhotos.toJpeg;

  var queue = Promise.resolve();
  function addFiles(files) {
    $('#photoErr').textContent = '';
    var room = 5 - state.photos.length;
    if (files.length > room) $('#photoErr').textContent = 'You can add up to 5 photos. Extra photos were skipped.';
    Array.prototype.slice.call(files, 0, Math.max(0, room)).forEach(function (file) {
      var p = { id: uid(), status: 'Preparing' };
      state.photos.push(p);
      renderPhotos();
      // Process one at a time to keep memory low on phones.
      queue = queue.then(function () { return processPhoto(p, file); });
    });
  }
  function processPhoto(p, file) {
    p.file = file;
    p.status = 'Preparing'; renderPhotos();
    return toJpeg(file).then(function (jpeg) {
      p.thumb = URL.createObjectURL(jpeg);
      p.status = 'Uploading'; renderPhotos();
      return fetch('/api/photos', { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: jpeg })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.message || 'upload'); return j; }); });
    }).then(function (j) {
      p.key = j.key; p.status = 'Done';
    }).catch(function (e) {
      p.status = e && e.message === 'unsupported' ? 'Not a photo' : 'Failed. Tap to retry';
      p.failed = true;
    }).then(function () { renderPhotos(); save(); });
  }
  function renderPhotos() {
    var box = $('#photos'); box.innerHTML = '';
    state.photos.forEach(function (p, i) {
      var d = document.createElement('div'); d.className = 'photo';
      if (p.thumb) { var im = document.createElement('img'); im.src = p.thumb; im.alt = 'Pool photo ' + (i + 1); d.appendChild(im); }
      else if (p.key) d.appendChild(document.createTextNode('Photo ' + (i + 1)));
      var st = document.createElement('span'); st.className = 'st'; st.textContent = p.key ? 'Uploaded' : p.status; d.appendChild(st);
      if (p.failed && p.file) d.addEventListener('click', function () { p.failed = false; queue = queue.then(function () { return processPhoto(p, p.file); }); });
      var rm = document.createElement('button'); rm.type = 'button'; rm.className = 'rm'; rm.textContent = 'X';
      rm.setAttribute('aria-label', 'Remove photo ' + (i + 1));
      rm.addEventListener('click', function (ev) { ev.stopPropagation(); state.photos = state.photos.filter(function (x) { return x !== p; }); renderPhotos(); save(); });
      d.appendChild(rm);
      box.appendChild(d);
    });
    var ready = state.photos.filter(function (p) { return p.key; }).length;
    var busy = state.photos.some(function (p) { return !p.key && !p.failed; });
    $('#photoNext').disabled = ready < 3 || busy;
    $('#photoNext').textContent = busy ? 'Uploading' : ready < 3 ? 'Add ' + (3 - ready) + ' more' : 'Next';
    $('#addPhotos').hidden = state.photos.length >= 5;
  }
  $('#file').addEventListener('change', function () { addFiles(this.files); this.value = ''; });
  $('#photoNext').addEventListener('click', function () { next(); });

  // ---------- Contact ----------
  var fields = ['name', 'phone', 'email', 'address'];
  function checkContact() {
    var bad = [];
    var v = {}; fields.forEach(function (f) { v[f] = $('#' + f).value.trim(); });
    if (v.name.length < 2) bad.push('name');
    if (v.phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '').length !== 10) bad.push('phone');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) bad.push('email');
    if (v.address.length < 5) bad.push('address');
    fields.forEach(function (f) { $('#' + f).setAttribute('aria-invalid', String(bad.indexOf(f) > -1)); });
    return { bad: bad, v: v };
  }
  fields.forEach(function (f) { $('#' + f).addEventListener('change', function () { state.a[f] = this.value.trim(); save(); }); });
  $('#contactNext').addEventListener('click', function () {
    var c = checkContact();
    if (c.bad.length) { $('#contactErr').textContent = 'Check the highlighted fields.'; return; }
    $('#contactErr').textContent = '';
    fields.forEach(function (f) { state.a[f] = c.v[f]; });
    if (state.a.inArea === false) submit(false); else next();
  });
  $$('[data-path]').forEach(function (b) {
    b.addEventListener('click', function () { submit(b.getAttribute('data-path') === 'estimate'); });
  });

  // ---------- Submit lead ----------
  var submitting = false;
  function submit(wantsEstimate) {
    if (submitting) return;
    submitting = true;
    var a = state.a;
    $$('.step', q).forEach(function (el) { el.classList.toggle('on', el.getAttribute('data-step') === 'submitting'); });
    post('/api/leads', {
      month: a.month, option: a.option, condition: a.condition, spa: a.spa === 'yes',
      zip: a.zip, photos: state.photos.filter(function (p) { return p.key; }).map(function (p) { return p.key; }),
      name: a.name, phone: a.phone, email: a.email, address: a.address,
      wantsEstimate: wantsEstimate, company: $('#company').value,
      utm: utm, fbclidAt: utm.fbclidAt, fbp: cookie('_fbp'), fbc: cookie('_fbc'), pageUrl: location.href,
    }).then(function (r) {
      // Lead fires only here, after the server stored a real submission.
      if (r.eventId) track('Lead', { content_name: a.option === 'resurface_tile' ? 'Resurfacing plus tile' : 'Resurfacing', value: a.option === 'resurface_tile' ? 5599 : 3999, currency: 'USD' }, r.eventId);
      state.lead = { id: r.leadId, token: r.token, next: r.next, month: r.month || a.month };
      save();
      route();
    }).catch(function (e) {
      show(state.step);
      var f = e.data && e.data.fields;
      $('#submitErr').textContent = e.message + (f ? ' (' + f.join(', ') + ')' : '');
      if (f && f.indexOf('photos') > -1) show(STEPS.indexOf('photos'));
      else if (state.a.inArea === false) $('#contactErr').textContent = e.message;
    }).then(function () { submitting = false; });
  }

  function route() {
    var L = state.lead;
    if (!L) return false;
    stickyOff = true; sticky.classList.add('hide');
    q.hidden = true;
    if (L.next === 'schedule' && !state.booking) { openScheduler(L.month); return true; }
    showDone();
    return true;
  }

  // ---------- Scheduler ----------
  var picked = null, calMonth = null;
  function openScheduler(month) {
    calMonth = month; picked = null;
    var s = $('#sched'); s.hidden = false;
    $('#schedTitle').textContent = 'Pick your start date in ' + MONTH_LABEL[month];
    $('#schedErr').textContent = '';
    $('#pick').hidden = true; $('#sum').hidden = true;
    updateSchedBtn();
    $('#cal').innerHTML = '<p class="hint">Loading dates.</p>';
    s.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return fetch('/api/calendar/' + month, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(renderCal)
      .catch(function () { $('#cal').innerHTML = '<p class="err">Dates did not load. Check your connection and reload the page.</p>'; });
  }
  function fmt(iso, opts) { return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', Object.assign({ timeZone: 'UTC' }, opts)); }
  function renderCal(data) {
    var cal = $('#cal'); cal.innerHTML = '';
    var head = document.createElement('div'); head.className = 'dow';
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].forEach(function (d) { var x = document.createElement('div'); x.textContent = d; head.appendChild(x); });
    cal.appendChild(head);
    data.weeks.forEach(function (w) {
      var row = document.createElement('div'); row.className = 'wk';
      if (!w.released) {
        var s = document.createElement('div'); s.className = 'soonrow';
        s.textContent = 'Week of ' + fmt(w.weekStart, { month: 'short', day: 'numeric' }) + ': Opening soon';
        row.appendChild(s); cal.appendChild(row); return;
      }
      for (var wd = 1; wd <= 5; wd++) {
        var d = w.days.filter(function (x) { return x.weekday === wd; })[0];
        var el;
        if (!d) { el = document.createElement('div'); el.className = 'day none'; row.appendChild(el); continue; }
        var label = fmt(d.date, { weekday: 'long', month: 'long', day: 'numeric' });
        if (d.status === 'open') {
          el = document.createElement('button'); el.type = 'button'; el.className = 'day open';
          el.setAttribute('aria-pressed', 'false'); el.setAttribute('aria-label', label + ', open');
          el.setAttribute('data-date', d.date);
          el.addEventListener('click', pick);
        } else {
          el = document.createElement('div'); el.className = 'day ' + (d.status === 'unavailable' ? 'unavailable' : 'none');
          el.setAttribute('aria-label', label + (d.status === 'unavailable' ? ', unavailable' : ', no slot'));
        }
        el.innerHTML = '<span class="n">' + Number(d.date.slice(8)) + '</span><span class="l">' +
          (d.status === 'open' ? 'Open' : d.status === 'unavailable' ? 'Unavailable' : '') + '</span>';
        row.appendChild(el);
      }
      cal.appendChild(row);
    });
    var none = data.openCount === 0;
    $('#noDates').hidden = !none;
    if (none) {
      $('#noDatesMsg').textContent = 'No dates are open in ' + MONTH_LABEL[calMonth] + ' right now. Pick another month or call ' + SITE.phone + '.';
      var box = $('#otherMonths'); box.innerHTML = '';
      Object.keys(MONTH_LABEL).filter(function (m) { return m !== calMonth; }).forEach(function (m) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'opt';
        b.innerHTML = '<b>See ' + MONTH_LABEL[m] + '</b>';
        b.addEventListener('click', function () { openScheduler(m); });
        box.appendChild(b);
      });
    }
  }
  function pick() {
    picked = this.getAttribute('data-date');
    $$('.day.open').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-date') === picked)); });
    updateSchedBtn();
  }
  function updateSchedBtn() {
    var b = $('#schedNext');
    b.disabled = !picked;
    b.textContent = picked ? 'Next: pick your finish' : 'Pick a date';
  }
  $('#schedNext').addEventListener('click', function () {
    if (!picked) return;
    state.date = picked; save();
    openPicker();
  });

  // ---------- Finish and tile, after the date ----------
  function longDate(iso) { return fmt(iso, { weekday: 'long', month: 'long', day: 'numeric' }); }
  function reveal(el) { el.hidden = false; el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  function openPicker() {
    $('#sched').hidden = true; $('#sum').hidden = true;
    $('#pickDate').textContent = 'Start date: ' + longDate(state.date);
    setupFinish();
    reveal($('#pick'));
  }
  $('#pickBack').addEventListener('click', function () { openScheduler(calMonth || state.lead.month); });

  // ---------- Summary ----------
  function openSummary() {
    var a = state.a, f = pickedBtn('finish'), t = withTile() ? pickedBtn('tile') : null;
    var base = PRICES.base[a.option] || 0, spa = a.spa === 'yes' ? PRICES.spa[a.option] || 0 : 0;
    var rows = [['Start date', longDate(state.date)], [OPTION_NAME[a.option], usd(base)]];
    if (spa) rows.push(['Attached spa', usd(spa)]);
    if (f) rows.push(['Finish: ' + f.getAttribute('data-label'), 'Included']);
    if (t) rows.push(['Tile: ' + t.getAttribute('data-label'), 'Included']);
    var t2 = a.tile2 && $('#tile2 option[value="' + a.tile2 + '"]');
    if (t2) rows.push(['Second choice tile: ' + t2.textContent, '']);
    var upgrade = [f, t].some(function (b) { return b && /\(upgrade\)/.test(b.getAttribute('data-label')); });
    rows.forEach(function (r) {
      if (/\(upgrade\)/.test(r[0])) r[1] = 'Upgrade';
      r[0] = r[0].replace(/ \(upgrade\)| \(special order\)/g, '').replace(/^(Tile: .*) tile$/, '$1');
    });
    var tb = $('#sumTable'); tb.innerHTML = '';
    rows.forEach(function (r) {
      var tr = document.createElement('tr');
      r.forEach(function (c) { var td = document.createElement('td'); td.textContent = c; tr.appendChild(td); });
      tb.appendChild(tr);
    });
    $('#sumUp').hidden = !upgrade;
    $('#sumTotal').textContent = usd(base + spa) + (upgrade ? ' plus upgrade' : '');
    $('#bookErr').textContent = '';
    $('#bookBtn').disabled = false; $('#bookBtn').textContent = 'Lock in my date';
    $('#pick').hidden = true;
    reveal($('#sum'));
  }
  $('#sumBack').addEventListener('click', openPicker);
  $('#bookBtn').addEventListener('click', function () {
    if (!state.date || !state.lead) return;
    var b = this; b.disabled = true; b.textContent = 'Locking in';
    $('#bookErr').textContent = '';
    var a = state.a;
    post('/api/bookings', { leadId: state.lead.id, token: state.lead.token, date: state.date, finish: a.finish, tile: withTile() ? a.tile : undefined, tile2: withTile() ? a.tile2 : undefined, pageUrl: location.href, fbp: cookie('_fbp'), fbc: cookie('_fbc'), utm: utm, fbclidAt: utm.fbclidAt })
      .then(function (r) {
        track('Schedule', {}, r.eventId);
        state.booking = r; save();
        $('#sum').hidden = true;
        showDone();
      }).catch(function (e) {
        b.disabled = false; b.textContent = 'Lock in my date';
        var f = e.data && e.data.fields;
        if (f) { openPicker(); return; }
        if (e.data && e.data.error === 'already_booked') { $('#bookErr').textContent = e.message; return; }
        openScheduler(calMonth || state.lead.month).then(function () { $('#schedErr').textContent = e.message + ' Pick another date.'; });
      });
  });

  // ---------- Confirmation ----------
  function showDone() {
    var L = state.lead, d = $('#done');
    d.hidden = false; q.hidden = true;
    $('#doneBooked').hidden = !state.booking;
    $('#doneEstimate').hidden = !(L.next === 'estimate' && !state.booking);
    $('#doneOut').hidden = L.next !== 'out_of_area';
    if (state.booking) {
      $('#doneDate').textContent = state.booking.booking.prettyDate;
      if (state.booking.booking.visitBy) $('#doneVisit').textContent = 'on or before ' + state.booking.booking.visitBy;
      var lab = $('#mkLabel').textContent;
      var t2 = state.a.tile2 && $('#tile2 option[value="' + state.a.tile2 + '"]');
      var price = state.booking.quote ? ' Your price: ' + usd(state.booking.quote.total) + '. Due today: $0.' : '';
      if (state.a.finish && lab) { $('#donePick').hidden = false; $('#donePick').textContent = 'Your pick: ' + lab + (t2 ? ' (second choice tile: ' + t2.textContent + ')' : '') + '.' + price; }
      $('#icsLink').href = state.booking.icsUrl;
      $('#gcalLink').href = state.booking.googleUrl;
    }
    $('#bar').style.width = '100%';
    if (location.hash !== '#confirmed') history.replaceState(null, '', '#confirmed');
    d.scrollIntoView({ behavior: 'smooth', block: 'start' });
    d.focus({ preventScroll: true });
  }

  // ---------- Sticky CTA: hide while the form is on screen ----------
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { sticky.classList.toggle('hide', stickyOff || en.isIntersecting); });
    }, { rootMargin: '0px 0px -20% 0px' }).observe($('#reserve'));
  }

  // ---------- Restore progress ----------
  (function restore() {
    $$('.opts[data-name]').forEach(markPressed);
    if (state.a.zip) { $('#zip').value = state.a.zip; zipChecked = state.a.zip; if (state.a.inArea === false) { $('#zipOut').hidden = false; $('#zipNext').textContent = 'Continue'; } }
    fields.forEach(function (f) { if (state.a[f]) $('#' + f).value = state.a[f]; });
    state.photos = (state.photos || []).filter(function (p) { return p.key; });
    renderPhotos();
    setupFinish();
    if (state.lead && route()) return;
    show(state.step || 0);
  })();
})();
