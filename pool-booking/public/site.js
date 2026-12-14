/* Website script: attribution, Meta Pixel, estimate form stepper, thank-you
   conversion. No framework. Pages work and read fine without it. */
(function () {
  'use strict';
  var SITE = window.SITE || {}, PAGE = SITE.page || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  function cookie(n) { var m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : undefined; }
  function post(url, body) {
    return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.message || 'Request failed'); e.data = j; throw e; } return j; }); });
  }

  // ---------- Attribution: last ad click wins, shared with the offer page ----------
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

  // ---------- Meta Pixel, loaded after the page finishes loading ----------
  var pixelOn = Boolean(SITE.pixelId);
  function track(name, data, eventId) { if (pixelOn) window.fbq('track', name, data || {}, eventId ? { eventID: eventId } : undefined); }
  if (pixelOn) {
    window.fbq('init', SITE.pixelId);
    window.fbq('track', 'PageView');
    var load = function () { var s = document.createElement('script'); s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js'; document.head.appendChild(s); };
    if (document.readyState === 'complete') setTimeout(load, 0); else window.addEventListener('load', function () { setTimeout(load, 0); });
  }
  if (PAGE.type === 'service') {
    var vc = 'vc.' + uid();
    track('ViewContent', { content_name: PAGE.name, content_category: PAGE.service }, vc);
    post('/api/track', { event: 'ViewContent', eventId: vc, pageUrl: location.href, fbp: cookie('_fbp'), fbc: cookie('_fbc') }).catch(function () {});
  }

  // ---------- Thank-you page: Lead fires once, only after a stored submission ----------
  if (PAGE.type === 'thankyou') {
    try {
      var pending = JSON.parse(sessionStorage.getItem('rv-lead') || 'null');
      if (pending && pending.eventId && !pending.fired) {
        track('Lead', { content_name: pending.name, content_category: pending.service }, pending.eventId);
        pending.fired = true;
        sessionStorage.setItem('rv-lead', JSON.stringify(pending));
      }
    } catch (e) {}
  }

  // ---------- Estimate form ----------
  var form = $('#est');
  if (!form) return;
  var steps = $$('.step', form);
  var cur = 0;
  var photos = [];
  var photoMin = Number(form.getAttribute('data-photo-min') || 0);
  var photoMax = Number(form.getAttribute('data-photo-max') || 0);
  var inArea = null, zipChecked = null;

  function show(i) {
    cur = Math.max(0, Math.min(i, steps.length - 1));
    steps.forEach(function (s, k) { s.classList.toggle('on', k === cur); });
    $('[data-bar]', form).style.width = Math.round((cur / steps.length) * 100) + '%';
    $('[data-count]', form).textContent = 'Step ' + (cur + 1) + ' of ' + steps.length;
    $('[data-back]', form).hidden = cur === 0;
  }
  function next() {
    show(cur + 1);
    var r = form.getBoundingClientRect();
    if (r.top < 0) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var first = $('input:not([type=hidden]):not([type=radio]):not([type=checkbox]), textarea', steps[cur]);
    if (first && window.matchMedia('(min-width: 900px)').matches) first.focus();
  }
  function err(step, msg) { var e = $('[data-err]', step); if (e) e.textContent = msg || ''; }
  $('[data-back]', form).addEventListener('click', function () { show(cur - 1); });

  function checkStep(step) {
    var type = step.getAttribute('data-type'), field = step.getAttribute('data-field');
    if (type === 'choice') return $$('input[name="' + field + '"]:checked', step).length ? '' : 'Pick one option.';
    if (type === 'multi') return $$('input[name="' + field + '"]:checked', step).length ? '' : 'Pick at least one option.';
    if (type === 'photos') {
      var ready = photos.filter(function (p) { return p.key; }).length;
      if (photos.some(function (p) { return !p.key && !p.failed; })) return 'Wait for the photos to finish uploading.';
      return ready < photoMin ? 'Add at least ' + photoMin + ' photos.' : '';
    }
    return '';
  }

  // Single choice: advance on tap.
  steps.forEach(function (step) {
    if (step.getAttribute('data-type') === 'choice') {
      $$('input', step).forEach(function (inp) {
        inp.addEventListener('change', function () { err(step, ''); setTimeout(next, 150); });
      });
    }
    var n = $('[data-next]', step);
    if (n) n.addEventListener('click', function () {
      if (step.getAttribute('data-type') === 'zip') return checkZip(step, n);
      var m = checkStep(step);
      err(step, m);
      if (!m) next();
    });
  });

  // ZIP: check the service area, but never block the lead.
  var zipInput = $('#zip', form);
  zipInput.addEventListener('input', function () {
    this.value = this.value.replace(/\D/g, '').slice(0, 5);
    zipChecked = null; $('[data-out]', form).hidden = true;
    $('[data-next]', zipInput.closest('.step')).textContent = 'Next';
  });
  function checkZip(step, btn) {
    var z = zipInput.value;
    if (!/^\d{5}$/.test(z)) { err(step, 'Enter your 5-digit ZIP code.'); zipInput.setAttribute('aria-invalid', 'true'); return; }
    err(step, ''); zipInput.removeAttribute('aria-invalid');
    if (zipChecked === z) { next(); return; }
    btn.disabled = true;
    fetch('/api/zip/' + z).then(function (r) { return r.json(); }).then(function (j) {
      inArea = Boolean(j.inArea); zipChecked = z;
      if (inArea) next(); else { $('[data-out]', form).hidden = false; btn.textContent = 'Continue'; }
    }).catch(function () { zipChecked = z; next(); }).then(function () { btn.disabled = false; });
  }

  // Photos (shared pipeline in /photos.js).
  var photoStep = $('[data-type=photos]', form);
  var queue = Promise.resolve();
  function renderPhotos() {
    if (!photoStep) return;
    var box = $('[data-photos]', photoStep); box.innerHTML = '';
    photos.forEach(function (p, i) {
      var d = document.createElement('div'); d.className = 'photo';
      if (p.thumb) { var im = document.createElement('img'); im.src = p.thumb; im.alt = 'Project photo ' + (i + 1); d.appendChild(im); }
      var st = document.createElement('span'); st.className = 'st'; st.textContent = p.key ? 'Uploaded' : p.status; d.appendChild(st);
      if (p.failed && p.file) d.addEventListener('click', function () { p.failed = false; queue = queue.then(function () { return processPhoto(p); }); });
      var rm = document.createElement('button'); rm.type = 'button'; rm.className = 'rm'; rm.textContent = 'X';
      rm.setAttribute('aria-label', 'Remove photo ' + (i + 1));
      rm.addEventListener('click', function (e) { e.stopPropagation(); photos = photos.filter(function (x) { return x !== p; }); renderPhotos(); });
      d.appendChild(rm); box.appendChild(d);
    });
    var busy = photos.some(function (p) { return !p.key && !p.failed; });
    var ready = photos.filter(function (p) { return p.key; }).length;
    var nb = $('[data-next]', photoStep);
    nb.disabled = busy;
    nb.textContent = busy ? 'Uploading' : ready ? 'Next' : (photoMin ? 'Add photos to continue' : 'Skip photos');
    $('[data-add]', photoStep).hidden = photos.length >= photoMax;
  }
  function processPhoto(p) {
    p.status = 'Preparing'; renderPhotos();
    return window.RevivePhotos.toJpeg(p.file).then(function (jpeg) {
      p.thumb = URL.createObjectURL(jpeg); p.status = 'Uploading'; renderPhotos();
      return window.RevivePhotos.upload(jpeg);
    }).then(function (j) { p.key = j.key; }).catch(function (e) {
      p.failed = true; p.status = e && e.message === 'unsupported' ? 'Not a photo' : 'Failed. Tap to retry';
    }).then(renderPhotos);
  }
  if (photoStep) {
    $('[data-file]', photoStep).addEventListener('change', function () {
      var files = Array.prototype.slice.call(this.files);
      var room = photoMax - photos.length;
      err(photoStep, files.length > room ? 'Up to ' + photoMax + ' photos. Extra photos were skipped.' : '');
      files.slice(0, Math.max(0, room)).forEach(function (f) {
        var p = { file: f, status: 'Preparing' };
        photos.push(p);
        queue = queue.then(function () { return processPhoto(p); });
      });
      renderPhotos();
      this.value = '';
    });
    renderPhotos();
  }

  // Submit.
  var contact = $('[data-type=contact]', form);
  var sending = false;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    // Any earlier step left incomplete: jump back to it.
    for (var i = 0; i < steps.length - 1; i++) {
      var m = steps[i].getAttribute('data-type') === 'zip' ? (/^\d{5}$/.test(zipInput.value) ? '' : 'Enter your 5-digit ZIP code.') : checkStep(steps[i]);
      if (m) { show(i); err(steps[i], m); return; }
    }
    var v = function (n) { var el = form.elements[n]; return el ? String(el.value || '').trim() : ''; };
    var bad = [];
    if (v('name').length < 2) bad.push('name');
    if (v('phone').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '').length !== 10) bad.push('phone');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) bad.push('email');
    if (form.elements.address.required && v('address').length < 5) bad.push('address');
    ['name', 'phone', 'email', 'address'].forEach(function (n) { form.elements[n].setAttribute('aria-invalid', String(bad.indexOf(n) > -1)); });
    if (bad.length) { err(contact, 'Check the highlighted fields.'); return; }
    err(contact, '');

    var answers = {};
    steps.forEach(function (s) {
      var t = s.getAttribute('data-type'), f = s.getAttribute('data-field');
      if (t === 'choice') { var c = $('input[name="' + f + '"]:checked', s); if (c) answers[f] = c.value; }
      if (t === 'multi') answers[f] = $$('input[name="' + f + '"]:checked', s).map(function (x) { return x.value; });
    });
    var pref = $('input[name=contactPref]:checked', form);
    var btn = $('[data-submit]', form);
    sending = true; btn.disabled = true; btn.textContent = 'Sending';
    var service = form.getAttribute('data-service');
    post('/api/inquiries', {
      service: service, answers: answers, zip: zipInput.value,
      photos: photos.filter(function (p) { return p.key; }).map(function (p) { return p.key; }),
      name: v('name'), phone: v('phone'), email: v('email'), address: v('address'), message: v('message'),
      contactPref: pref ? pref.value : 'call', company: v('company'),
      utm: utm, fbclidAt: utm.fbclidAt, fbp: cookie('_fbp'), fbc: cookie('_fbc'), pageUrl: location.href,
    }).then(function (r) {
      try { sessionStorage.setItem('rv-lead', JSON.stringify({ eventId: r.eventId, service: service, name: PAGE.name || service })); } catch (x) {}
      location.href = form.getAttribute('data-thanks');
    }).catch(function (x) {
      sending = false; btn.disabled = false; btn.textContent = 'Get my free estimate';
      err(contact, (x.message || 'Something went wrong.') + ' You can also call ' + SITE.phone + '.');
    });
  });

  show(0);
})();
