(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var WD = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  var PATTERNS = { 3: '3 slots: Mon, Wed, Fri', 2: '2 slots: Tue, Thu', 1: '1 slot: single day', 0: '0: week blocked' };
  var data = { months: [], leads: [], today: '' };

  function api(method, url, body) {
    return fetch(url, { method: method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' })
      .then(function (r) {
        if (r.status === 401) { showLogin(); throw new Error('Log in again.'); }
        return r.json().then(function (j) { if (!r.ok) throw new Error(j.message || j.error || 'Request failed'); return j; });
      });
  }
  function showLogin() { $('#login').hidden = false; $('#app').hidden = true; }
  function showApp() { $('#login').hidden = true; $('#app').hidden = false; }

  $('#loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    api('POST', '/api/admin/login', { password: $('#pw').value }).then(function () { $('#pw').value = ''; boot(); })
      .catch(function (err) { $('#loginMsg').textContent = err.message; });
  });
  $('#logout').addEventListener('click', function () { api('POST', '/api/admin/logout').then(showLogin); });
  $$('header [data-tab]').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('header [data-tab]').forEach(function (x) { x.classList.toggle('on', x === b); });
      $('#tab-cal').hidden = b.dataset.tab !== 'cal';
      $('#tab-inq').hidden = b.dataset.tab !== 'inq';
      $('#tab-leads').hidden = b.dataset.tab !== 'leads';
      $('#tab-ref').hidden = b.dataset.tab !== 'ref';
    });
  });

  function boot() {
    return Promise.all([api('GET', '/api/admin/months'), api('GET', '/api/admin/leads'), api('GET', '/api/admin/inquiries'), api('GET', '/api/admin/refs')]).then(function (r) {
      data.months = r[0].months; data.today = r[0].today; data.leads = r[1].leads; data.inq = r[2]; data.refs = r[3];
      showApp(); renderCalendars(); renderLeads(); renderInquiries(); renderRefs();
      if (location.hash.indexOf('#inq-') === 0) {
        var ie = document.getElementById(location.hash.slice(1));
        if (ie) { ie.classList.add('hl'); ie.scrollIntoView(); }
      }
      if (location.hash.indexOf('#lead-') === 0) {
        $('header [data-tab=leads]').click();
        var el = document.getElementById(location.hash.slice(1));
        if (el) { el.classList.add('hl'); el.scrollIntoView(); }
      }
    }).catch(function () {});
  }

  // ---------------- Referrals and yard signs ----------------
  var KIND = { sign: 'Yard sign', link: 'Share link' };
  function money(n) { return n ? '$' + Number(n).toLocaleString('en-US') : ''; }
  function offerName(k) { var o = (data.refs.offers || []).filter(function (x) { return x.key === k; })[0]; return o ? o.name : k; }
  function reward(k) { var o = (data.refs.offers || []).filter(function (x) { return x.key === k; })[0]; return o && o.reward; }

  function renderRefs() {
    var R = data.refs;
    var sel = $('#roffer');
    if (!sel.options.length) sel.innerHTML = R.offers.map(function (o) { return '<option value="' + esc(o.key) + '">' + esc(o.name) + '</option>'; }).join('');
    $('#refRewards').textContent = 'Rewards: ' + R.offers.map(function (o) { return o.name + ' ' + (o.reward ? money(o.reward) : 'not set'); }).join(' · ') +
      '. Customers only see a reward once its amount is set.';
    $('#refCodes').innerHTML = R.codes.length ? '<table><thead><tr><th>Code</th><th>Type</th><th>Offer</th><th>Where and who</th><th>Scans</th><th>Leads</th><th>Booked or won</th><th></th></tr></thead><tbody>' +
      R.codes.map(function (c) {
        return '<tr data-code="' + esc(c.code) + '"' + (c.active ? '' : ' class="muted"') + '><td><b>' + esc(c.code) + '</b><br><a href="' + esc(c.url) + '" target="_blank" rel="noopener">' + esc(c.url.replace(/^https?:\/\//, '')) + '</a></td>' +
          '<td>' + esc(KIND[c.kind]) + '</td><td>' + esc(offerName(c.offer)) + '</td>' +
          '<td>' + esc([c.label, c.referrer_name, c.referrer_phone].filter(Boolean).join(' · ')) + '</td>' +
          '<td>' + c.scans + '</td><td>' + c.leads + '</td><td>' + c.won + '</td><td class="row">' +
          (c.kind === 'sign' ? '<a class="btn" href="/api/admin/refs/' + esc(c.code) + '/sign.pdf">Sign PDF</a>' : '') +
          '<a class="btn sec" href="/api/admin/refs/' + esc(c.code) + '/qr.svg">QR code</a>' +
          '<button class="btn sec" data-act="toggle">' + (c.active ? 'Turn off' : 'Turn on') + '</button></td></tr>';
      }).join('') + '</tbody></table>' : '<p class="muted">No signs or links yet.</p>';
    $('#refLeads').innerHTML = R.referred.length ? '<table><thead><tr><th>Date</th><th>Name</th><th>Offer</th><th>Status</th><th>Referred by</th><th>Reward</th></tr></thead><tbody>' +
      R.referred.map(function (x) {
        var c = R.codes.filter(function (k) { return k.code === x.ref_code; })[0];
        var amt = reward(x.offer);
        return '<tr data-type="' + x.type + '" data-id="' + esc(x.id) + '"><td>' + esc(String(x.created_at).slice(0, 10)) + '</td><td>' + esc(x.name) + '<br><span class="muted">' + esc(x.phone) + '</span></td>' +
          '<td>' + esc(offerName(x.offer)) + '</td><td>' + esc(x.status) + (x.slot_date ? '<br><span class="muted">' + esc(String(x.slot_date).slice(0, 10)) + '</span>' : '') + '</td>' +
          '<td>' + esc(c ? c.describe : x.ref_code) + '</td><td>' + (amt ? esc(money(amt)) + '<br>' : '') +
          (x.ref_reward_paid_at ? 'Paid ' + esc(String(x.ref_reward_paid_at).slice(0, 10)) + ' <button class="btn sec" data-act="unpaid">Undo</button>' : '<button class="btn" data-act="paid">Mark paid</button>') + '</td></tr>';
      }).join('') + '</tbody></table>' : '<p class="muted">No referred leads yet.</p>';
  }
  function reloadRefs(text) {
    return api('GET', '/api/admin/refs').then(function (r) { data.refs = r; renderRefs(); if (text) { $('#refMsg').className = 'msg ok'; $('#refMsg').textContent = text; } });
  }
  $('#refForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var body = {};
    $$('#refForm [name]').forEach(function (i) { body[i.name] = i.value.trim(); });
    api('POST', '/api/admin/refs', body).then(function (r) {
      $$('#refForm input').forEach(function (i) { i.value = ''; });
      return reloadRefs('Created ' + r.code.code + '. ' + (r.code.kind === 'sign' ? 'Download its sign PDF below.' : 'Send the link to the customer.'));
    }).catch(function (err) { $('#refMsg').className = 'msg err'; $('#refMsg').textContent = err.message; });
  });
  $('#refCodes').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act=toggle]'); if (!b) return;
    var code = b.closest('tr').dataset.code;
    var c = data.refs.codes.filter(function (k) { return k.code === code; })[0];
    api('POST', '/api/admin/refs/' + code, { active: !c.active }).then(function () { return reloadRefs(code + (c.active ? ' turned off.' : ' turned on.')); });
  });
  $('#refLeads').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var tr = b.closest('tr');
    api('POST', '/api/admin/referred/' + tr.dataset.type + '/' + tr.dataset.id, { paid: b.dataset.act === 'paid' }).then(function () { return reloadRefs(); });
  });

  // ---------------- Calendars ----------------
  function fmt(iso) { return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); }
  function opt(v, label, cur) { return '<option value="' + v + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + esc(label) + '</option>'; }
  function dayClass(d, released) {
    if (!d.slot) return ['none', 'No slot'];
    if (d.booked) return ['booked', 'Booked'];
    if (d.manualBlocked) return ['manual', 'Blocked (manual)'];
    if (d.blocked) return ['auto', 'Blocked (auto)'];
    var c = d.manualUnblocked ? 'unblocked ' : '';
    if (d.tooSoon) return [c + 'past', 'Too soon/past'];
    if (d.held) return [c + 'held', 'Held back'];
    if (!released) return [c + 'soon', 'Not released'];
    return [c + 'open', d.manualUnblocked ? 'Open (unblocked)' : 'Open'];
  }

  function renderCalendars() {
    var root = $('#tab-cal');
    root.innerHTML = '<p class="muted">Today: ' + esc(data.today) + '. Click a pattern day to block it or unblock it. Booked days cannot be toggled; manage them under Leads and bookings.</p>' +
      '<div class="legend"><span class="d open">Open</span><span class="d booked">Booked</span><span class="d auto">Blocked (auto)</span><span class="d manual">Blocked (manual)</span><span class="d unblocked open">Unblocked by you</span><span class="d held">Held back (open, not shown to customers)</span><span class="d soon">Not released</span><span class="d past">Too soon or past</span></div>';
    data.months.forEach(function (m) { root.appendChild(monthCard(m)); });
  }

  function monthCard(m) {
    var v = m.view, c = v.config;
    var card = document.createElement('div'); card.className = 'card'; card.id = 'm-' + m.key;
    var patternDays = v.weeks.reduce(function (n, w) { return n + w.days.filter(function (d) { return d.slot; }).length; }, 0);
    var blocked = v.weeks.reduce(function (n, w) { return n + w.days.filter(function (d) { return d.blocked; }).length; }, 0);
    var booked = v.weeks.reduce(function (n, w) { return n + w.days.filter(function (d) { return d.booked; }).length; }, 0);
    var html = '<h2>' + esc(m.label) + ' 2027</h2>' +
      '<p class="muted">' + patternDays + ' pattern days. ' + blocked + ' blocked. ' + booked + ' booked. ' + v.openCount + ' open to customers now. ' + (c.shownDates > 0 ? 'Customers see ' + c.shownDates + ' dates this month, booked ones included.' : v.releasedWeeks + ' of ' + v.weeks.length + ' weeks released.') + '</p>' +
      '<div class="grid">' +
      '<div><label>Weekly pattern</label><select name="pattern">' + [3, 2, 1, 0].map(function (p) { return opt(p, PATTERNS[p], c.pattern); }).join('') + '</select></div>' +
      '<div><label>Single day (pattern 1)</label><select name="singleDay">' + [1, 2, 3, 4, 5].map(function (d) { return opt(d, WD[d], c.singleDay); }).join('') + '</select></div>' +
      '<div><label>Block percent</label><input name="blockPercent" type="number" min="0" max="100" value="' + c.blockPercent + '"></div>' +
      '<div><label>Block seed</label><input name="blockSeed" value="' + esc(c.blockSeed) + '" placeholder="' + esc(m.key) + '"></div>' +
      '<div><label>Dates shown to customers (max 12; 0 = use release rules)</label><input name="shownDates" type="number" min="0" max="12" value="' + c.shownDates + '"></div>' +
      '<div><label>Visible weeks (N)</label><input name="visibleWeeks" type="number" min="0" max="6" value="' + c.visibleWeeks + '"></div>' +
      '<div><label>Release when open dates below</label><input name="releaseThreshold" type="number" min="0" max="20" value="' + c.releaseThreshold + '"></div>' +
      '<div><label>Minimum notice (days)</label><input name="minLeadDays" type="number" min="0" max="30" value="' + c.minLeadDays + '"></div>' +
      '</div>' +
      '<h3>Weeks</h3><table><thead><tr><th>Week of</th><th>Pattern this week</th><th>Opens on date</th><th>Days</th></tr></thead><tbody>';
    v.weeks.forEach(function (w) {
      var o = c.weekOverrides[w.weekStart];
      var cur = o ? String(o.pattern) : '';
      html += '<tr data-week="' + w.weekStart + '"><td><b>' + fmt(w.weekStart) + '</b><br><span class="muted">' + (w.released ? 'Released' : 'Opening soon') + '</span></td>' +
        '<td><select name="ov">' + opt('', 'Month default', cur) + [3, 2, 1, 0].map(function (p) { return opt(p, PATTERNS[p], cur); }).join('') + '</select>' +
        '<select name="ovDay"' + (cur === '1' ? '' : ' hidden') + '>' + [1, 2, 3, 4, 5].map(function (d) { return opt(d, WD[d], o ? o.singleDay : c.singleDay); }).join('') + '</select></td>' +
        '<td><input type="date" name="relOn" value="' + esc(c.releaseOn[w.weekStart] || '') + '"></td><td><div class="days">' +
        w.days.map(function (d) {
          var k = dayClass(d, w.released);
          return '<button type="button" class="d ' + k[0] + '" data-date="' + d.date + '"' + (!d.slot || d.booked ? ' disabled' : '') + '>' + WD[d.weekday] + ' ' + fmt(d.date) + '<small>' + k[1] + '</small></button>';
        }).join('') + '</div></td></tr>';
    });
    html += '</tbody></table><p class="msg" data-msg></p><div class="row"><button class="btn" data-save>Save ' + esc(m.label) + '</button>' +
      '<button class="btn sec" data-reset title="Hide weeks again that opened automatically">Reset released weeks</button></div>';
    card.innerHTML = html;

    $$('select[name=ov]', card).forEach(function (s) {
      s.addEventListener('change', function () { s.parentNode.querySelector('[name=ovDay]').hidden = s.value !== '1'; });
    });
    var msg = $('[data-msg]', card);
    function done(r, text) { m.view = r.view; card.replaceWith(monthCard(m)); var nm = $('#m-' + m.key + ' [data-msg]'); nm.className = 'msg ok'; nm.textContent = text; }
    function fail(e) { msg.className = 'msg err'; msg.textContent = e.message; }

    $('[data-save]', card).addEventListener('click', function () {
      var body = {}, overrides = {}, releaseOn = {};
      ['pattern', 'singleDay', 'blockPercent', 'shownDates', 'visibleWeeks', 'releaseThreshold', 'minLeadDays'].forEach(function (n) { body[n] = Number($('[name=' + n + ']', card).value); });
      body.blockSeed = $('[name=blockSeed]', card).value.trim();
      $$('tr[data-week]', card).forEach(function (tr) {
        var wk = tr.dataset.week, ov = $('[name=ov]', tr).value, rel = $('[name=relOn]', tr).value;
        if (ov !== '') overrides[wk] = { pattern: Number(ov), singleDay: Number($('[name=ovDay]', tr).value) };
        if (rel) releaseOn[wk] = rel;
      });
      body.weekOverrides = overrides; body.releaseOn = releaseOn;
      api('PUT', '/api/admin/months/' + m.key, body).then(function (r) { done(r, 'Saved.'); }).catch(fail);
    });
    $('[data-reset]', card).addEventListener('click', function () {
      api('POST', '/api/admin/months/' + m.key + '/reset-release').then(function (r) { done(r, 'Released weeks reset to the current rules.'); }).catch(fail);
    });
    $$('.d[data-date]', card).forEach(function (b) {
      b.addEventListener('click', function () {
        api('POST', '/api/admin/months/' + m.key + '/toggle', { date: b.dataset.date }).then(function (r) { done(r, 'Updated ' + fmt(b.dataset.date) + '.'); }).catch(fail);
      });
    });
    return card;
  }

  // ---------------- Leads ----------------
  $('#filter').addEventListener('change', renderLeads);
  $('#search').addEventListener('input', renderLeads);

  function matches(l) {
    var f = $('#filter').value, s = $('#search').value.trim().toLowerCase();
    var active = l.booking_status && l.booking_status !== 'released';
    if (f === 'reserved' && l.booking_status !== 'reserved') return false;
    if (f === 'confirmed' && l.booking_status !== 'confirmed') return false;
    if (f === 'estimate' && !(l.wants_estimate && l.in_service_area)) return false;
    if (f === 'out' && l.in_service_area) return false;
    if (f === 'nobooking' && (active || l.wants_estimate || !l.in_service_area)) return false;
    if (s && [l.name, l.phone, l.email, l.zip, l.address].join(' ').toLowerCase().indexOf(s) === -1) return false;
    return true;
  }

  function renderLeads() {
    var list = data.leads.filter(matches);
    $('#leadCount').textContent = list.length + ' of ' + data.leads.length + ' leads';
    var root = $('#leads'); root.innerHTML = '';
    list.forEach(function (l) {
      var el = document.createElement('div'); el.className = 'lead'; el.id = 'lead-' + l.id;
      var pills = '';
      if (l.booking_status) pills += '<span class="pill ' + l.booking_status + '">' + esc(l.statusLabel) + (l.slot_date ? ': ' + esc(l.slot_date) : '') + '</span> ';
      if (l.visitBy) pills += '<span class="pill">Agreement visit by ' + esc(l.visitBy) + '</span> ';
      if (!l.in_service_area) pills += '<span class="pill out">Outside service area</span> ';
      else if (l.wants_estimate && !l.booking_status) pills += '<span class="pill est">Estimate request</span> ';
      else if (!l.booking_status) pills += '<span class="pill">No date picked</span> ';
      var active = l.booking_status && l.booking_status !== 'released';
      el.innerHTML = '<h3>' + esc(l.name) + ' <span class="muted">' + esc(new Date(l.created_at).toLocaleString()) + '</span></h3>' + pills +
        '<p><a href="tel:' + esc(l.phone) + '">' + esc(l.phone) + '</a> | <a href="mailto:' + esc(l.email) + '">' + esc(l.email) + '</a></p>' +
        '<div class="thumbs">' + l.photoUrls.map(function (u, i) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img loading="lazy" src="' + esc(u) + '" alt="Photo ' + (i + 1) + '"></a>'; }).join('') + '</div>' +
        '<table>' + l.answers.map(function (r) { return '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>' +
        (l.booking_id ? '<div class="row" style="margin-top:10px">' +
          (l.booking_status === 'reserved' ? '<button class="btn" data-act="confirm">Confirm</button>' : '') +
          '<div><label>New date</label><input type="date" data-newdate min="2027-01-01" max="2027-03-31" value="' + esc(l.slot_date || '') + '"></div>' +
          '<button class="btn sec" data-act="reschedule">' + (active ? 'Reschedule' : 'Re-book on this date') + '</button>' +
          (active ? '<button class="btn warn" data-act="release">Release date</button>' : '') +
          '<label style="font-weight:400"><input type="checkbox" data-notify checked> Email the customer</label>' +
          '</div>' : '<div class="row" style="margin-top:10px"><div><label>Book a date</label><input type="date" data-newdate min="2027-01-01" max="2027-03-31"></div>' +
          '<button class="btn" data-book>Book this date (confirmed)</button><label style="font-weight:400"><input type="checkbox" data-notify checked> Email the customer</label></div>') +
        '<label style="margin-top:10px">Notes</label><textarea data-notes rows="2" style="width:100%">' + esc(l.admin_notes) + '</textarea>' +
        '<p class="msg" data-msg></p>';
      var msg = $('[data-msg]', el);
      $$('[data-act]', el).forEach(function (b) {
        b.addEventListener('click', function () {
          var act = b.dataset.act;
          if (act === 'release' && !confirm('Release this date? The slot reopens unless the day is blocked.')) return;
          api('POST', '/api/admin/bookings/' + l.booking_id, { action: act, date: $('[data-newdate]', el).value, notify: $('[data-notify]', el).checked })
            .then(function () { return boot(); })
            .then(function () { var n = $('#lead-' + l.id + ' [data-msg]'); if (n) { n.className = 'msg ok'; n.textContent = 'Done.'; } })
            .catch(function (e) { msg.className = 'msg err'; msg.textContent = e.message; });
        });
      });
      var bookBtn = $('[data-book]', el);
      if (bookBtn) bookBtn.addEventListener('click', function () {
        api('POST', '/api/admin/leads/' + l.id + '/book', { date: $('[data-newdate]', el).value, notify: $('[data-notify]', el).checked })
          .then(function () { return boot(); })
          .catch(function (e) { msg.className = 'msg err'; msg.textContent = e.message; });
      });
      $('[data-notes]', el).addEventListener('change', function () {
        var t = this.value;
        api('POST', '/api/admin/leads/' + l.id + '/notes', { notes: t }).then(function () { l.admin_notes = t; msg.className = 'msg ok'; msg.textContent = 'Notes saved.'; })
          .catch(function (e) { msg.className = 'msg err'; msg.textContent = e.message; });
      });
      root.appendChild(el);
    });
  }

  // ---------------- Website inquiries ----------------
  var filtersReady = false;
  function renderInquiries() {
    var d = data.inq;
    if (!filtersReady) {
      Object.keys(d.services).forEach(function (k) { $('#iservice').insertAdjacentHTML('beforeend', '<option value="' + esc(k) + '">' + esc(d.services[k]) + '</option>'); });
      d.statuses.forEach(function (k) { $('#istatus').insertAdjacentHTML('beforeend', '<option value="' + k + '">' + k[0].toUpperCase() + k.slice(1) + '</option>'); });
      ['#iservice', '#istatus'].forEach(function (s) { $(s).addEventListener('change', renderInquiries); });
      $('#isearch').addEventListener('input', renderInquiries);
      filtersReady = true;
    }
    var fs = $('#iservice').value, st = $('#istatus').value, q = $('#isearch').value.trim().toLowerCase();
    var list = d.inquiries.filter(function (i) {
      return (!fs || i.service === fs) && (!st || i.status === st) &&
        (!q || [i.name, i.phone, i.email, i.zip, i.address].join(' ').toLowerCase().indexOf(q) > -1);
    });
    $('#inqCount').textContent = list.length + ' of ' + d.inquiries.length;
    var root = $('#inqs'); root.innerHTML = '';
    list.forEach(function (i) {
      var el = document.createElement('div'); el.className = 'lead'; el.id = 'inq-' + i.id;
      el.innerHTML = '<h3>' + esc(i.name) + ' <span class="muted">' + esc(new Date(i.created_at).toLocaleString()) + '</span></h3>' +
        '<span class="pill ' + i.status + '">' + esc(i.status) + '</span> <span class="pill">' + esc(d.services[i.service] || i.service) + '</span>' +
        (i.in_service_area ? '' : ' <span class="pill out">Outside service area</span>') +
        '<p><a href="tel:' + esc(i.phone) + '">' + esc(i.phone) + '</a> | <a href="mailto:' + esc(i.email) + '">' + esc(i.email) + '</a> | prefers ' + esc(i.contact_pref) + '</p>' +
        '<div class="thumbs">' + i.photoUrls.map(function (u, k) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img loading="lazy" src="' + esc(u) + '" alt="Photo ' + (k + 1) + '"></a>'; }).join('') + '</div>' +
        '<table>' + i.rows.map(function (r) { return '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>' +
        '<div class="row" style="margin-top:10px"><div><label>Status</label><select data-status>' + d.statuses.map(function (s) { return '<option' + (s === i.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div></div>' +
        '<label style="margin-top:10px">Notes</label><textarea data-notes rows="2" style="width:100%">' + esc(i.admin_notes) + '</textarea><p class="msg" data-msg></p>';
      var msg = $('[data-msg]', el);
      function save(body, text) {
        api('POST', '/api/admin/inquiries/' + i.id, body).then(function (r) { i.status = r.status; i.admin_notes = r.admin_notes; msg.className = 'msg ok'; msg.textContent = text; })
          .catch(function (e) { msg.className = 'msg err'; msg.textContent = e.message; });
      }
      $('[data-status]', el).addEventListener('change', function () { save({ status: this.value }, 'Status saved.'); });
      $('[data-notes]', el).addEventListener('change', function () { save({ notes: this.value }, 'Notes saved.'); });
      root.appendChild(el);
    });
  }

  boot();
})();
