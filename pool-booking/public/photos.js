/* Shared photo pipeline: decode (including HEIC), fix rotation, resize to
   1600 px and encode as JPEG in the browser. Used by the offer page and the
   website estimate forms. Exposes window.RevivePhotos. */
(function () {
  'use strict';
  var MAX_EDGE = 1600, QUALITY = 0.8;
  var heicLoader = null;
  function loadHeic2any() {
    if (window.heic2any) return Promise.resolve(window.heic2any);
    if (!heicLoader) heicLoader = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = '/vendor/heic2any.js';
      s.onload = function () { res(window.heic2any); }; s.onerror = function () { heicLoader = null; rej(new Error('heic loader')); };
      document.head.appendChild(s);
    });
    return heicLoader;
  }
  function withTimeout(p, ms) {
    return new Promise(function (res, rej) {
      var t = setTimeout(function () { rej(new Error('timeout')); }, ms);
      Promise.resolve(p).then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); });
    });
  }
  function isHeic(file) {
    if (/hei[cf]/i.test(file.type) || /\.(heic|heif)$/i.test(file.name || '')) return Promise.resolve(true);
    return file.slice(4, 12).arrayBuffer().then(function (b) {
      var t = String.fromCharCode.apply(null, new Uint8Array(b));
      return /^ftyp(heic|heix|hevc|hevx|heim|heis|mif1|msf1)/.test(t);
    }).catch(function () { return false; });
  }
  function decodeImage(blob) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(blob), img = new Image();
      img.onload = function () { res({ img: img, url: url }); };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('decode')); };
      img.src = url;
    });
  }
  // Returns a compressed JPEG Blob. The <img> path applies EXIF rotation in
  // current Safari and Chrome. HEIC that the browser cannot decode (Chrome,
  // Firefox, older Safari) goes through heic2any, loaded only when needed.
  function toJpeg(file) {
    return decodeImage(file).catch(function () {
      return isHeic(file).then(function (heic) {
        if (!heic) throw new Error('unsupported');
        return loadHeic2any().then(function (h2a) { return withTimeout(h2a({ blob: file, toType: 'image/jpeg', quality: 0.92 }), 60000); })
          .then(function (out) { return decodeImage(Array.isArray(out) ? out[0] : out); });
      });
    }).then(function (d) {
      var w = d.img.naturalWidth, h = d.img.naturalHeight, s = Math.min(1, MAX_EDGE / Math.max(w, h));
      var c = document.createElement('canvas');
      c.width = Math.round(w * s); c.height = Math.round(h * s);
      c.getContext('2d').drawImage(d.img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(d.url);
      return new Promise(function (res, rej) {
        c.toBlob(function (b) { c.width = c.height = 0; b ? res(b) : rej(new Error('encode')); }, 'image/jpeg', QUALITY);
      });
    });
  }


  function upload(blob) {
    return fetch('/api/photos', { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: blob })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.message || 'upload'); return j; }); });
  }
  window.RevivePhotos = { toJpeg: toJpeg, upload: upload, isHeic: isHeic };
})();
