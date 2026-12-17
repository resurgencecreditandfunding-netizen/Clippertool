// Digital business card: /card/ (a page to share by link or QR code) and
// /card/otis-wellon.vcf (the "Save contact" file, with the owner's photo).
import QRCode from 'qrcode';
import { SITE } from '../../config/site.js';
import { SERVICES } from '../../config/services.js';
import { AREAS } from '../../config/areas.js';
import { escapeHtml as h } from '../util.js';

export const CARD = {
  path: '/card/',
  vcf: '/card/otis-wellon.vcf',
  name: 'Otis Wellon',
  first: 'Otis',
  last: 'Wellon',
  title: 'Owner',
};

// What the customer gets, by service. Every line matches a promise the site
// already makes; keep it that way.
const OUTCOMES = {
  'pool-renovation': 'A smooth new quartz finish and fresh tile, refilled and ready to swim in.',
  demolition: 'A cleared lot with the debris hauled away, ready for what comes next.',
  'selective-demolition': 'The kitchen, bath or walls torn out and hauled off, so the next trade can start.',
  concrete: 'A new driveway, patio or pool deck, poured and finished.',
};

// Problems the customer does not have to deal with.
const NO_WORRIES = [
  ['No surprise bill', 'You get a written scope and price before any work starts.'],
  ['No money up front on resurfacing', 'Materials are due after the drain and prep. The balance is due the day we finish and start filling.'],
  ['No chasing a contractor', 'We call back within minutes during business hours, or the next business day after hours.'],
  ['No juggling crews', 'We handle the tear-out, the haul-off and the new work, so there is no gap between trades.'],
  ['No mess left behind', 'We haul the debris away, leave the site clean and walk the finished job with you.'],
  ['No guessing on the finish', '20-year manufacturer material warranty on the quartz finish, plus our 1-year labor warranty.'],
];

const digits = () => SITE.phoneDisplay.replace(/\D/g, '');
const track = (url, content) => `${url}${url.includes('?') ? '&' : '?'}utm_source=business_card&utm_medium=card&utm_content=${content}`;

// QR code as inline SVG, built without async work so the page renders at startup.
export function qrSvgSync(text, size = 220) {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const n = qr.modules.size;
  const q = 2;
  let d = '';
  for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) if (qr.modules.get(r, c)) d += `M${c + q} ${r + q}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 2 * q} ${n + 2 * q}" width="${size}" height="${size}" shape-rendering="crispEdges" role="img" aria-label="QR code for this card"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

const fold = (line) => {
  // vCard lines are folded at 75 characters, continuation lines start with a space.
  const out = [];
  for (let i = 0; i < line.length; i += 74) out.push((i ? ' ' : '') + line.slice(i, i + 74));
  return out.join('\r\n');
};
const vEsc = (s) => String(s).replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;');

export function vcard(url) {
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${vEsc(CARD.last)};${vEsc(CARD.first)};;;`,
    `FN:${vEsc(CARD.name)}`,
    `ORG:${vEsc(SITE.businessName)}`,
    `TITLE:${vEsc(CARD.title)}`,
    `TEL;TYPE=WORK,VOICE,CELL:+1${digits()}`,
    `EMAIL;TYPE=INTERNET,WORK:${SITE.email}`,
    `URL:${url}/`,
    `NOTE:${vEsc('Pool renovation, demolition and concrete in Central Florida. Written price before work starts. Hours: ' + SITE.hours + '.')}`,
    'END:VCARD',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function cardPage(ctx) {
  const url = `${ctx.url}${CARD.path}`;
  const tel = `tel:+1${digits()}`;
  const counties = AREAS.map((a) => a.county).join(', ');
  const title = `${SITE.businessName} | Pool, Demolition and Concrete`;
  const desc = `A written price before work starts, and the site left clean. Call or text ${SITE.phoneDisplay}.`;
  const services = SERVICES.map((s) => `<a class="row" href="${h(track(`/${s.slug}/`, s.slug))}"><b>${h(s.name)}</b><span>${h(OUTCOMES[s.slug] || s.short)}</span></a>`).join('');
  const worries = NO_WORRIES.map(([t, d]) => `<li><b>${h(t)}.</b> ${h(d)}</li>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${h(title)}</title>
<meta name="description" content="${h(desc)}">
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="${h(url)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${h(title)}">
<meta property="og:description" content="${h(desc)}">
<meta property="og:url" content="${h(url)}">
<meta property="og:image" content="${h(ctx.url)}/img/card-og.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b0b0b">
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<style>
*{box-sizing:border-box}
body{margin:0;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0b0b0b;color:#161616;-webkit-font-smoothing:antialiased}
.card{max-width:440px;margin:0 auto;background:#fff;min-height:100vh}
.top{background:#0b0b0b;color:#fff;padding:24px 20px 22px}
.brand{font-weight:800;letter-spacing:.02em;font-size:.95rem}.brand span{color:#8fd19e}
.top h1{margin:14px 0 8px;font-size:1.65rem;line-height:1.2;letter-spacing:-.01em}
.top p{margin:0;color:#d8e0da;line-height:1.45}
.acts{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:16px}
.act{display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 4px;border-radius:12px;background:#eef5f0;color:#164628;text-decoration:none;font-weight:700;font-size:.85rem}
.act svg{width:24px;height:24px}
.save{display:block;margin:0 16px;padding:15px;border-radius:12px;background:#1f5c35;color:#fff;text-align:center;font-weight:700;text-decoration:none;font-size:1.05rem}
.sec{padding:20px 16px 4px}
.sec h2{font-size:.8rem;text-transform:uppercase;letter-spacing:.08em;color:#4f6370;margin:0 0 8px}
.no{list-style:none;margin:0;padding:0}
.no li{position:relative;padding:10px 0 10px 30px;border-bottom:1px solid #dde5df;line-height:1.45;color:#2a3a33}
.no li::before{content:"";position:absolute;left:4px;top:14px;width:14px;height:8px;border-left:3px solid #1f5c35;border-bottom:3px solid #1f5c35;transform:rotate(-45deg)}
.no b{color:#161616}
.offer{display:block;border-radius:12px;background:#0b0b0b;color:#fff;padding:16px;text-decoration:none}
.offer b{display:block;font-size:1.15rem}.offer .p{color:#8fd19e;font-size:1.6rem;font-weight:800}
.offer span{color:#d8e0da;font-size:.92rem}
.row{display:block;padding:12px 2px;border-bottom:1px solid #dde5df;color:#161616;text-decoration:none}
.row b{display:block}.row span{color:#4f6370;font-size:.92rem}
.info p{margin:0 0 6px;line-height:1.45}
.qr{text-align:center;padding:20px 16px 28px}
.qr svg{max-width:200px;height:auto;border:1px solid #dde5df;border-radius:10px}
.qr p{color:#4f6370;font-size:.9rem;margin:8px 0 12px}
.share{border:2px solid #0b0b0b;background:#fff;border-radius:12px;padding:12px 18px;font-weight:700;font-family:inherit;font-size:1rem;cursor:pointer}
.foot{text-align:center;color:#4f6370;font-size:.8rem;padding:0 16px 30px}
.foot a{color:#1f5c35}
.sr{position:absolute;left:-9999px}
</style>
</head>
<body>
<main class="card">
<header class="top">
<div class="brand">REVIVE SERVICES <span>OF CENTRAL FLORIDA</span></div>
<h1>Your pool refinished, your lot cleared, your new driveway poured.</h1>
<p>One call, one written price and one crew from tear-out to finish. Pool renovation, demolition and concrete across Central Florida.</p>
</header>
<nav class="acts" aria-label="Contact">
<a class="act" href="${tel}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>Call</a>
<a class="act" href="sms:+1${digits()}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>Text</a>
<a class="act" href="mailto:${h(SITE.email)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/></svg>Email</a>
<a class="act" href="${h(track('/', 'website'))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/></svg>Website</a>
</nav>
<a class="save" href="${h(CARD.vcf)}" download>Save our number</a>

<section class="sec"><h2>What you won't have to deal with</h2><ul class="no">${worries}</ul></section>

<section class="sec"><h2>Current offer</h2>
<a class="offer" href="${h(track('/pool-resurfacing-special/', 'offer'))}"><b>Quartz pool resurfacing</b><span class="p">$3,999</span><br><span>Pools up to 450 sq ft. Material and labor included. Nothing up front. January to March 2027.</span></a>
</section>

<section class="sec"><h2>What you get</h2>${services}</section>

<section class="sec info"><h2>Details</h2>
<p><b>Phone:</b> <a href="${tel}">${h(SITE.phoneDisplay)}</a></p>
<p><b>Email:</b> <a href="mailto:${h(SITE.email)}">${h(SITE.email)}</a></p>
<p><b>Hours:</b> ${h(SITE.hours)}</p>
<p><b>Service area:</b> ${h(counties)} counties</p>
${SITE.googleReviews ? `<p><a href="${h(SITE.googleReviews)}" target="_blank" rel="noopener">Read our Google reviews</a></p>` : ''}
</section>

<section class="qr"><h2 class="sr">Share this card</h2>
${qrSvgSync(url)}
<p>Scan to open this card on another phone.</p>
<button class="share" id="share" type="button">Share this card</button>
</section>
<p class="foot"><a href="/">${h(ctx.url.replace(/^https?:\/\//, ''))}</a> · <a href="/privacy/">Privacy</a></p>
</main>
<script>
document.getElementById('share').addEventListener('click', function () {
  var data = { title: ${JSON.stringify(title)}, text: ${JSON.stringify(`${SITE.businessName}: pool renovation, demolition and concrete`)}, url: ${JSON.stringify(url)} };
  var b = this;
  if (navigator.share) { navigator.share(data).catch(function () {}); return; }
  (navigator.clipboard ? navigator.clipboard.writeText(data.url) : Promise.reject()).then(function () { b.textContent = 'Link copied'; }, function () { prompt('Copy this link', data.url); });
});
</script>
</body>
</html>`;
}
