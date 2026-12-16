// Server-rendered website pages. Every page is plain HTML with inline CSS so it
// loads fast on phones and is fully readable by search engines without JavaScript.
import { SITE } from '../../config/site.js';
import { SERVICES, GENERAL_FORM } from '../../config/services.js';
import { AREAS } from '../../config/areas.js';
import { REVIEWS, GOOGLE_RATING } from '../../config/reviews.js';
import { PHOTOS, PROJECTS, SERVICE_PHOTOS, SIGN_PHOTOS, HOME_PHOTOS, AREA_PHOTOS } from '../../config/projects.js';

export const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const tel = `tel:${SITE.phoneE164}`;
const base = (s) => s.name.replace(/ Services$/, '');
const jsonLd = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

export const CSS = `
:root{--black:#0b0b0b;--ink:#161616;--white:#fff;--green:#1f5c35;--green-d:#164628;--green-l:#2e7d4a;--tint:#eef5f0;--line:#dde5df;--muted:#4b5563;--bad:#b42318;--r:12px}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{margin:0;font:17px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--ink);background:var(--white);padding-bottom:72px}
@media(min-width:900px){body{padding-bottom:0}}
h1,h2,h3{line-height:1.2;margin:0 0 .5em;color:var(--black)}
h1{font-size:1.75rem;letter-spacing:-.015em}
@media(min-width:900px){h1{font-size:2.4rem}}
h2{font-size:1.5rem}
h3{font-size:1.12rem}
p{margin:0 0 1em}
a{color:var(--green)}
img{max-width:100%;height:auto}
.wrap{max-width:1080px;margin:0 auto;padding:0 18px}
.narrow{max-width:720px}
.skip{position:absolute;left:-999px}.skip:focus{left:10px;top:10px;background:#fff;padding:8px;z-index:99}
/* header */
.hdr{background:var(--black);color:#fff;position:sticky;top:0;z-index:30}
.hdr .wrap{display:flex;align-items:center;gap:14px;min-height:60px}
.logo{color:#fff;text-decoration:none;font-weight:800;line-height:1.1;font-size:1.02rem;margin-right:auto;white-space:nowrap}
.logo span{display:block;font-weight:600;font-size:.62rem;color:#b9d7c3;letter-spacing:.04em;text-transform:uppercase}
.logo b{color:#6fcf8f}
.nav{display:none}
.nav a{color:#fff;text-decoration:none;font-weight:600;font-size:.92rem;padding:8px 9px;border-radius:8px;white-space:nowrap}
.nav a:hover,.nav a[aria-current=page]{background:#ffffff1a}
.hphone{color:#fff;font-weight:800;text-decoration:none;white-space:nowrap;background:var(--green);padding:8px 10px;border-radius:8px;font-size:.88rem}
.menu summary{list-style:none;cursor:pointer;color:#fff;font-weight:700;padding:7px 10px;border:1px solid #ffffff55;border-radius:8px;font-size:.9rem}
.menu summary:after,.menu[open] summary:after{content:none}
.menu summary::-webkit-details-marker{display:none}
.menu[open] .mnav{display:flex}
.mnav{display:none;flex-direction:column;position:absolute;left:0;right:0;top:60px;background:var(--black);padding:8px 18px 16px;border-top:1px solid #ffffff22}
.mnav a{color:#fff;text-decoration:none;padding:12px 0;border-bottom:1px solid #ffffff1a;font-weight:600}
@media(min-width:1120px){.nav{display:flex;gap:0}.menu{display:none}}
/* sections */
.hero{background:var(--black);color:#fff;padding:36px 0 40px}
.hero h1{color:#fff}
.hero p.lead{font-size:1.1rem;color:#e5e7eb;max-width:640px}
.eyebrow{color:#6fcf8f;font-weight:700;font-size:.85rem;text-transform:uppercase;letter-spacing:.07em;margin-bottom:.5em}
.crumbs{font-size:.85rem;color:#9ca3af;margin-bottom:10px}.crumbs a{color:#cfe8d7}
.band{padding:44px 0}
.band.alt{background:var(--tint)}
.band.dark{background:var(--black);color:#fff}.band.dark h2{color:#fff}
.btns{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
.btn{display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:10px;padding:14px 20px;font:inherit;font-weight:800;font-size:1.02rem;text-decoration:none;cursor:pointer;min-height:52px;touch-action:manipulation}
.btn-g{background:var(--green);color:#fff}.btn-g:hover{background:var(--green-d)}
.btn-w{background:#fff;color:var(--black);border:2px solid #fff}
.btn-o{background:transparent;color:var(--black);border:2px solid var(--black)}
.hero .btn-o{color:#fff;border-color:#fff}
.btn-block{width:100%}
.btn[disabled]{opacity:.5;cursor:not-allowed}
.trust{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:20px;font-size:.92rem;color:#d1d5db;padding:0;list-style:none}
.trust li:before{content:"";display:inline-block;width:8px;height:8px;background:#6fcf8f;border-radius:2px;margin-right:8px;vertical-align:1px}
.grid{display:grid;gap:16px}
@media(min-width:640px){.g2{grid-template-columns:1fr 1fr}}
@media(min-width:900px){.g4{grid-template-columns:repeat(4,1fr)}.g3{grid-template-columns:repeat(3,1fr)}.g4b{grid-template-columns:1fr 1fr}}
@media(min-width:640px) and (max-width:899px){.g4,.g3{grid-template-columns:1fr 1fr}}
.card{background:#fff;border:1px solid var(--line);border-radius:var(--r);padding:20px;display:flex;flex-direction:column}
.card h3 a{color:var(--black);text-decoration:none}
.card p{color:var(--muted);flex:1}
.card .links{display:flex;gap:14px;flex-wrap:wrap;font-weight:700}
.offer{background:var(--green);color:#fff;border-radius:var(--r);padding:20px;margin:22px 0}
.offer p{margin:0 0 12px;font-weight:700;font-size:1.05rem}
.offer a{color:#fff}
.list{list-style:none;padding:0;margin:0}
.list li{padding:10px 0 10px 30px;position:relative;border-bottom:1px solid var(--line)}
.list li:last-child{border-bottom:0}
.list li:before{content:"";position:absolute;left:4px;top:18px;width:14px;height:8px;border-left:3px solid var(--green);border-bottom:3px solid var(--green);transform:rotate(-45deg)}
.inc{display:grid;gap:14px}
@media(min-width:760px){.inc{grid-template-columns:1fr 1fr}}
.inc div{border-left:4px solid var(--green);background:#fff;padding:12px 16px;border-radius:0 10px 10px 0}
.inc h3{margin-bottom:.25em}.inc p{margin:0;color:var(--muted)}
ol.steps{counter-reset:s;list-style:none;padding:0;margin:0;display:grid;gap:12px}
@media(min-width:900px){ol.steps{grid-template-columns:repeat(5,1fr)}}
ol.steps li{counter-increment:s;background:#fff;border:1px solid var(--line);border-radius:var(--r);padding:16px}
ol.steps li:before{content:counter(s);display:inline-flex;width:30px;height:30px;border-radius:99px;background:var(--black);color:#fff;font-weight:800;align-items:center;justify-content:center;margin-bottom:8px}
ol.steps b{display:block}ol.steps span{color:var(--muted);font-size:.95rem}
.ph{border:2px dashed #9bb8a5;border-radius:var(--r);aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;text-align:center;color:var(--muted);font-size:.85rem;padding:10px;background:#fff}
.gal{display:grid;grid-template-columns:1fr 1fr;gap:10px}
@media(min-width:760px){.gal{grid-template-columns:repeat(3,1fr);gap:16px}}
.pic{margin:0}.pic img{width:100%;height:auto;aspect-ratio:3/4;object-fit:cover;border-radius:var(--r);display:block;background:#e6ece8}
.pic figcaption{font-size:.88rem;color:var(--muted);margin-top:6px;line-height:1.35}
.more{margin-top:14px;font-weight:700}
.reviews{display:grid;gap:14px;margin-top:16px}@media(min-width:760px){.reviews{grid-template-columns:repeat(3,1fr)}}
.review{margin:0;background:#fff;border:1px solid #dfe6e1;border-radius:var(--r);padding:18px}.review .stars{color:#b8860b;letter-spacing:2px;font-size:1.05rem}.review p{margin:8px 0 10px}.review figcaption{font-size:.9rem;color:var(--muted)}.rating{font-weight:800}
@media(min-width:1000px){.gal4{grid-template-columns:repeat(4,1fr)}}
@media(max-width:759px){.gal>.pic:first-child:nth-last-child(odd){grid-column:1/-1}.gal>.pic:first-child:nth-last-child(odd) img{aspect-ratio:4/3}}
.owner{margin:0 0 24px;display:grid;gap:12px}.owner img{width:100%;max-width:320px;height:auto;border-radius:var(--r)}.owner-quote{font-size:1.08rem;margin:0 0 6px}.owner-name{margin:0;color:var(--muted)}
.placeholder{background:#fff8e1;border:2px dashed #c79a1a;border-radius:var(--r);padding:12px 14px;font-size:.95rem;color:#5a4300;margin:12px 0}
details{border-bottom:1px solid var(--line)}
summary{cursor:pointer;font-weight:700;padding:14px 32px 14px 0;list-style:none;position:relative}
summary::-webkit-details-marker{display:none}
summary:after{content:"+";position:absolute;right:6px;top:10px;font-size:1.4rem;color:var(--green)}
details[open] summary:after{content:"-"}
.chips{display:flex;flex-wrap:wrap;gap:8px;padding:0;list-style:none}
.chips li,.chips a{background:#fff;border:1px solid var(--line);border-radius:99px;padding:6px 12px;font-size:.92rem;text-decoration:none;color:var(--ink)}
.cta-band{background:var(--black);color:#fff;padding:40px 0;text-align:center}
.cta-band h2{color:#fff}
.cta-band .btns{justify-content:center}
/* footer */
footer{background:var(--black);color:#d1d5db;padding:38px 0 30px;font-size:.93rem}
footer h2{color:#fff;font-size:1rem;margin-bottom:.6em}
footer a{color:#fff;text-decoration:none}
footer p a,.legal a,.slim footer a{text-decoration:underline}
footer ul{list-style:none;padding:0;margin:0}footer li{margin:6px 0}
.fgrid{display:grid;gap:24px}
@media(min-width:760px){.fgrid{grid-template-columns:1.3fr 1fr 1fr}}
.legal{border-top:1px solid #ffffff22;margin-top:26px;padding-top:16px;color:#9ca3af;font-size:.85rem}
.sticky{position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid var(--line);padding:9px 12px calc(9px + env(safe-area-inset-bottom));display:flex;gap:10px;z-index:40;transition:transform .2s}
.sticky.hide{transform:translateY(110%)}
.sticky .btn{flex:1;min-height:48px;padding:10px}
.sticky .btn-o{flex:0 0 auto}
@media(min-width:900px){.sticky{display:none}}
/* forms */
.fwrap{max-width:620px;margin:0 auto}
.q{background:#fff;border:1px solid var(--line);border-radius:16px;padding:20px;box-shadow:0 8px 28px rgba(0,0,0,.06)}
.progress{height:8px;background:var(--tint);border-radius:99px;overflow:hidden}
.progress i{display:block;height:100%;width:0;background:var(--green);transition:width .25s}
.stepbar{display:flex;justify-content:space-between;align-items:center;font-size:.88rem;color:var(--muted);margin:8px 0 12px;min-height:32px}
.back{background:none;border:0;color:var(--green);font:inherit;font-weight:700;cursor:pointer;padding:6px 0}
.js .step{display:none}.js .step.on{display:block}
.step{border:0;padding:0;margin:0 0 18px;min-width:0}
.step legend{padding:0;width:100%}
.step legend h2{font-size:1.3rem;margin-bottom:.25em}
.help{color:var(--muted);font-size:.93rem;margin:0 0 10px}
.opts{display:grid;gap:10px;margin-top:10px}
.opt{position:relative;display:block}
.opt input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}
.opt span{display:flex;align-items:center;gap:10px;border:2px solid var(--line);border-radius:12px;padding:14px 16px;min-height:56px;font-weight:600;background:#fff}
.opt span:before{content:"";flex:0 0 18px;height:18px;border:2px solid #9ca3af;border-radius:99px}
.opt input[type=checkbox]+span:before{border-radius:4px}
.opt input:checked+span{border-color:var(--green);background:var(--tint)}
.opt input:checked+span:before{background:var(--green);border-color:var(--green);box-shadow:inset 0 0 0 3px #fff}
.opt input:focus-visible+span{outline:3px solid var(--green);outline-offset:2px}
.field{margin:12px 0}
.field label{display:block;font-weight:700;margin-bottom:4px}
.field input,.field textarea{width:100%;font:inherit;font-size:16px;padding:13px 12px;border:2px solid var(--line);border-radius:10px;background:#fff;color:var(--ink)}
.field textarea{min-height:96px;resize:vertical}
.field input:focus,.field textarea:focus{outline:3px solid var(--green);outline-offset:1px}
[aria-invalid=true]{border-color:var(--bad)!important}
.err{color:var(--bad);font-size:.92rem;min-height:1.2em;margin:6px 0 0}
.note{background:var(--tint);border-radius:10px;padding:12px 14px;font-size:.95rem;margin:12px 0}
.actions{display:grid;gap:10px;margin-top:14px}
.hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.photos{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}
.photo{position:relative;aspect-ratio:1;border-radius:10px;overflow:hidden;background:var(--tint);display:flex;align-items:center;justify-content:center;font-size:.8rem;color:var(--muted);text-align:center}
.photo img{width:100%;height:100%;object-fit:cover}
.photo .st{position:absolute;left:0;right:0;bottom:0;background:rgba(0,0,0,.72);color:#fff;font-size:.75rem;padding:3px}
.photo .rm{position:absolute;top:4px;right:4px;background:#fff;border:0;border-radius:99px;width:30px;height:30px;font-weight:800;cursor:pointer}
.filebtn{position:relative;overflow:hidden;width:100%}
.filebtn input{position:absolute;inset:0;opacity:0;cursor:pointer;font-size:0}
.inline{display:flex;flex-wrap:wrap;gap:8px}
.inline .opt span{min-height:44px;padding:8px 14px}
.consent{font-size:.82rem;color:var(--muted);margin-top:10px}
.slim .hdr .wrap{min-height:56px}
[hidden]{display:none!important}
`;

const nav = (path) => {
  const items = [...SERVICES.map((s) => [`/${s.slug}/`, s.name]), ['/service-areas/', 'Service Areas'], ['/contact/', 'Contact']];
  const links = items.map(([href, label]) => `<a href="${href}"${path.startsWith(href) ? ' aria-current="page"' : ''}>${h(label)}</a>`).join('');
  return `<nav class="nav" aria-label="Main">${links}</nav>
<details class="menu"><summary aria-label="Menu">Menu</summary><nav class="mnav" aria-label="Mobile">${links}<a href="/projects/">Projects</a><a href="/about/">About</a></nav></details>`;
};

const logo = `<a class="logo" href="/">Revive <b>Services</b><span>of Central Florida</span></a>`;

function header(path, slim) {
  return `<header class="hdr"><div class="wrap">${logo}${slim ? '' : nav(path)}<a class="hphone" href="${tel}">${h(SITE.phoneDisplay)}</a></div></header>`;
}

function footer(slim) {
  const year = new Date().getFullYear();
  if (slim) {
    return `<footer><div class="wrap"><p><b>${h(SITE.businessName)}</b>${SITE.license ? ` | License #${h(SITE.license)}` : ''} | <a href="${tel}">${h(SITE.phoneDisplay)}</a> | <a href="/privacy/">Privacy</a></p></div></footer>`;
  }
  return `<footer><div class="wrap"><div class="fgrid">
<div><h2>${h(SITE.businessName)}</h2><p>Pool renovation, total and selective demolition, and concrete services across Central Florida.</p>
<p><a href="${tel}">${h(SITE.phoneDisplay)}</a><br><a href="mailto:${h(SITE.email)}">${h(SITE.email)}</a><br>${h(SITE.hours)}${SITE.license ? `<br>License #${h(SITE.license)}` : ''}</p></div>
<div><h2>Services</h2><ul>${SERVICES.map((s) => `<li><a href="/${s.slug}/">${h(s.name)}</a></li>`).join('')}<li><a href="/pool-resurfacing-special/">Pool resurfacing special</a></li></ul></div>
<div><h2>Service areas</h2><ul>${AREAS.map((a) => `<li><a href="/service-areas/${a.slug}/">${h(a.county)} County</a></li>`).join('')}</ul></div>
</div><div class="legal">&copy; ${year} ${h(SITE.businessName)}. <a href="/about/">About</a> | <a href="/projects/">Projects</a> | <a href="/contact/">Contact</a> | <a href="/privacy/">Privacy policy</a></div></div></footer>`;
}

// ---------- Structured data ----------
export function businessLd(url) {
  return {
    '@context': 'https://schema.org',
    '@type': 'GeneralContractor',
    '@id': `${url}/#business`,
    name: SITE.businessName,
    url: `${url}/`,
    telephone: '+1-321-304-0312',
    email: SITE.email,
    image: `${url}/img/og.png`,
    logo: `${url}/img/logo.png`,
    sameAs: [SITE.googleReviews],
    openingHoursSpecification: [
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '08:00', closes: '17:00' },
      { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: '08:00', closes: '13:00' },
    ],
    address: { '@type': 'PostalAddress', addressRegion: 'FL', addressCountry: 'US' },
    areaServed: AREAS.map((a) => ({ '@type': 'AdministrativeArea', name: `${a.county} County, Florida` })),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Services',
      itemListElement: SERVICES.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.name, url: `${url}/${s.slug}/` } })),
    },
  };
}
const crumbsLd = (url, items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${url}${path}` })),
});
const faqLd = (faqs) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});
const crumbsHtml = (items) => `<nav class="crumbs" aria-label="Breadcrumb">${items.map(([n, p], i) => (i < items.length - 1 ? `<a href="${p}">${h(n)}</a> / ` : `<span aria-current="page">${h(n)}</span>`)).join('')}</nav>`;

// ---------- Layout ----------
export function layout(ctx, { path, title, description, noindex = false, ld = [], body, slim = false, sticky = '/contact/', page = {}, extraScripts = [] }) {
  const canonical = `${ctx.url}${path}`;
  const pixel = ctx.pixelId
    ? `<link rel="preconnect" href="https://connect.facebook.net" crossorigin>`
    : '';
  return `<!doctype html>
<html lang="en" class="nojs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${h(title)}</title>
<meta name="description" content="${h(description)}">
<link rel="canonical" href="${h(canonical)}">
${noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${h(SITE.businessName)}">
<meta property="og:title" content="${h(title)}">
<meta property="og:description" content="${h(description)}">
<meta property="og:url" content="${h(canonical)}">
<meta property="og:image" content="${h(ctx.url)}/img/og.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b0b0b">
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/img/logo.png">
${pixel}
<script>document.documentElement.className='js';window.SITE=${JSON.stringify({ pixelId: ctx.pixelId || '', phone: SITE.phoneDisplay, page }).replace(/</g, '\\u003c')};
!function(f){if(f.fbq)return;var n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[]}(window);</script>
<style>${CSS}</style>
${[businessLd(ctx.url), ...ld].map(jsonLd).join('\n')}
</head>
<body class="${slim ? 'slim' : ''}">
<a class="skip" href="#main">Skip to content</a>
${header(path, slim)}
<main id="main">
${body}
</main>
${footer(slim)}
${sticky ? `<div class="sticky" id="sticky"><a class="btn btn-g" href="${sticky}">Free estimate</a><a class="btn btn-o" href="${tel}">Call</a></div>` : ''}
${extraScripts.map((s) => `<script src="${s}" defer></script>`).join('')}
<script src="/site.js" defer></script>
</body>
</html>`;
}

const ctaBand = (href, text = 'Get a free estimate') => `<section class="cta-band"><div class="wrap narrow">
<h2>Ready for a price</h2><p>Answer a few questions and get a free written estimate. Or call and talk to us now.</p>
<div class="btns"><a class="btn btn-g" href="${href}">${h(text)}</a><a class="btn btn-w" href="${tel}">Call ${h(SITE.phoneDisplay)}</a></div></div></section>`;

const serviceCards = () => `<div class="grid g4">${SERVICES.map((s) => `<article class="card"><h3><a href="/${s.slug}/">${h(s.name)}</a></h3><p>${h(s.short)}</p>
<div class="links"><a href="/${s.slug}/">${h(base(s))} details</a><a href="/${s.slug}/estimate/">Get an estimate</a></div></article>`).join('')}</div>`;

const faqHtml = (faqs) => faqs.map(([q, a]) => `<details><summary>${h(q)}</summary><p>${h(a)}</p></details>`).join('');

// Responsive job photo. Sizes match the .gal grid (2 columns on phones, 3 from 760px).
export function pic(key, { eager = false, caption = true, sizes = '(min-width:1100px) 340px, (min-width:760px) 31vw, 48vw' } = {}) {
  const p = PHOTOS[key];
  if (!p) throw new Error(`Unknown photo ${key}`);
  const src = (w) => `/img/work/${p.file}-${w}.webp`;
  return `<figure class="pic"><img src="${src(720)}" srcset="${src(480)} 480w, ${src(720)} 720w, ${src(960)} 960w" sizes="${sizes}" width="720" height="960" alt="${h(p.alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">${caption ? `<figcaption>${h(caption === true ? p.caption : caption)}</figcaption>` : ''}</figure>`;
}
// With an odd count, the first photo spans both phone columns so no photo sits alone.
// An entry is a photo key, or [key, caption] to give the photo a different caption.
export const gallery = (keys, opts = {}) => `<div class="gal${keys.length === 4 ? ' gal4' : ''}">${keys.map((e, i) => {
  const [k, caption] = Array.isArray(e) ? e : [e, true];
  return pic(k, { ...opts, caption, ...(i === 0 && keys.length % 2 ? { sizes: '(min-width:1100px) 340px, (min-width:760px) 31vw, 92vw' } : {}) });
}).join('')}</div>`;
const projectsFor = (pred) => PROJECTS.filter(pred);
const projectLinks = (list) => list.map((p) => `<p class="more"><a href="/projects/${p.slug}/">See the full ${h(p.title[0].toLowerCase() + p.title.slice(1))}</a></p>`).join('');

// Google reviews as text. Shared by the website and the resurfacing special page.
export const reviewsHtml = () => `<p class="rating">${h(GOOGLE_RATING.rating)} out of 5 stars from ${GOOGLE_RATING.count} Google reviews</p><div class="reviews">${REVIEWS.map((r) => `<figure class="review"><div class="stars" aria-label="5 out of 5 stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div><blockquote style="margin:0"><p>${h(r.text)}</p></blockquote><figcaption>${r.name ? `${h(r.name)}, ` : ""}Google review</figcaption></figure>`).join('')}</div>`;

const areaChips = () => `<ul class="chips">${AREAS.map((a) => `<li><a href="/service-areas/${a.slug}/">${h(a.county)} County</a></li>`).join('')}</ul>`;

// ---------- Pages ----------
const HOME_FAQS = [
  ['What areas do you serve?', `We serve Orange, Seminole, Volusia, Osceola, Lake and Brevard counties in Central Florida. If you are just outside those counties, call ${SITE.phoneDisplay} and ask.`],
  ['Are estimates free?', 'Yes. Send your project details and photos online or call us. You get a free written estimate.'],
  ...(SITE.license ? [['Are you licensed?', `Yes. Our Florida license number is ${SITE.license}.`]] : []),
  ['Can you handle demolition and the new concrete in one job?', 'Yes. We break out old concrete or structures, haul the debris away and pour the new slab, deck or driveway. One contractor means one schedule and one point of contact.'],
];

export function homePage(ctx) {
  const body = `
<section class="hero"><div class="wrap">
<p class="eyebrow">Serving Central Florida</p>
<h1>Pool renovation, demolition and concrete in Central Florida</h1>
<p class="lead">We resurface and renovate pools, take down structures, tear out interiors and pour new concrete. One contractor from breakout to finish.</p>
<div class="btns"><a class="btn btn-g" href="#services">Get a free estimate</a><a class="btn btn-o" href="${tel}">Call ${h(SITE.phoneDisplay)}</a></div>
<ul class="trust">${SITE.license ? `<li>License #${h(SITE.license)}</li>` : ''}<li>Free written estimates</li><li>6 Central Florida counties</li></ul>
</div></section>

<section class="band" id="services"><div class="wrap">
<h2>Choose your project</h2><p>Pick a service to see what is included or to start your free estimate.</p>
${serviceCards()}
<div class="offer"><p>Pool resurfacing special: quartz resurfacing for pools up to 450 sq ft, $3,999, material and labor included. No money up front.</p><a class="btn btn-w" href="/pool-resurfacing-special/">See the special</a></div>
</div></section>

<section class="band alt"><div class="wrap narrow">
<h2>One contractor from breakout to finish</h2>
<p>Most renovation jobs need more than one trade. A new pool deck needs the old deck broken out, the debris hauled away and new concrete poured. A remodel needs the old kitchen torn out before anything new goes in.</p>
<p>We do demolition, concrete and pool work ourselves. You get one schedule, one point of contact and no waiting between trades.</p>
<ul class="list"><li>${h(SITE.experience)}.</li><li>Written scope and price before work starts.</li><li>Debris hauled away and the site left clean.</li></ul>
</div></section>

<section class="band"><div class="wrap">
<h2>How it works</h2>
<ol class="steps"><li><b>Tell us about the job</b><span>Answer a few questions online or call.</span></li><li><b>We review it</b><span>We look at your photos and visit if needed.</span></li><li><b>Written quote</b><span>Scope, price and schedule in writing.</span></li><li><b>We do the work</b><span>On the agreed schedule.</span></li><li><b>Walk-through</b><span>We check the finished job with you.</span></li></ol>
</div></section>

<section class="band alt"><div class="wrap">
<h2>Recent projects</h2>
<p>Real jobs from our crews in all four services: pool renovation, total demolition, selective demolition and concrete.</p>
${gallery(HOME_PHOTOS)}
<p class="more"><a href="/projects/">See our projects, start to finish</a></p>
<h2 style="margin-top:32px">Reviews</h2>
${reviewsHtml()}
<div class="btns"><a class="btn btn-g" href="${h(SITE.googleReviews)}" target="_blank" rel="noopener">Read our Google reviews</a><a class="btn btn-o" href="${h(SITE.googleWriteReview)}" target="_blank" rel="noopener">Leave a review</a></div>
</div></section>

<section class="band"><div class="wrap narrow">
<h2>Service areas</h2><p>We work across six Central Florida counties.</p>${areaChips()}
<p style="margin-top:12px"><a href="/service-areas/">See all cities we serve</a></p>
</div></section>

<section class="band alt"><div class="wrap narrow"><h2>Common questions</h2>${faqHtml(HOME_FAQS)}</div></section>
${ctaBand('#services')}`;
  return layout(ctx, {
    path: '/',
    title: 'Pool Renovation, Demolition & Concrete | Central Florida',
    description: 'Revive Services of Central Florida: pool resurfacing and renovation, total and selective demolition, and concrete driveways, patios and pool decks. Free estimates.',
    ld: [faqLd(HOME_FAQS)],
    body,
    sticky: '#services',
    page: { type: 'home' },
  });
}

export function servicePage(ctx, s) {
  const crumbs = [['Home', '/'], [s.name, `/${s.slug}/`]];
  const est = `/${s.slug}/estimate/`;
  const others = SERVICES.filter((x) => x.slug !== s.slug);
  const body = `
<section class="hero"><div class="wrap">
${crumbsHtml(crumbs)}
<h1>${h(s.h1)}</h1>
${s.intro.map((p, i) => `<p class="${i === 0 ? 'lead' : ''}">${h(p)}</p>`).join('')}
<div class="btns"><a class="btn btn-g" href="${est}">Get a free estimate</a><a class="btn btn-o" href="${tel}">Call ${h(SITE.phoneDisplay)}</a></div>
<ul class="trust">${SITE.license ? `<li>License #${h(SITE.license)}</li>` : ''}<li>Free written estimates</li><li>Takes about 2 minutes</li></ul>
</div></section>

<section class="band"><div class="wrap">
<h2>${h(base(s))} services</h2>
<div class="inc">${s.includes.map(([t, d]) => `<div><h3>${h(t)}</h3><p>${h(d)}</p></div>`).join('')}</div>
${s.offer ? `<div class="offer"><p>${h(s.offer.text)}</p><a class="btn btn-w" href="${s.offer.href}">${h(s.offer.cta)}</a></div>` : ''}
</div></section>

<section class="band alt"><div class="wrap narrow">
<h2>Signs it is time</h2><ul class="list">${s.signs.map((x) => `<li>${h(x)}</li>`).join('')}</ul>
${SIGN_PHOTOS[s.slug] ? `<h3 style="margin-top:24px">When it is time to resurface</h3><p>Photos from pools we were called to fix. If yours looks like any of these, the finish is near the end of its life.</p>${gallery(SIGN_PHOTOS[s.slug])}` : ''}
<div class="btns"><a class="btn btn-g" href="${est}">Start your free estimate</a></div>
</div></section>

<section class="band"><div class="wrap">
<h2>How it works</h2>
<ol class="steps">${s.process.map(([t, d]) => `<li><b>${h(t)}</b><span>${h(d)}</span></li>`).join('')}</ol>
</div></section>

<section class="band alt"><div class="wrap">
<h2>${h(base(s))} projects</h2>
${(SERVICE_PHOTOS[s.slug] || []).length
    ? `${gallery(SERVICE_PHOTOS[s.slug])}${projectLinks(projectsFor((p) => p.service === s.slug || SERVICE_PHOTOS[s.slug].some((k) => p.stages.some(([, ks]) => ks.includes(k)))))}`
    : `<p>Photos of recent ${h(base(s).toLowerCase())} jobs are coming soon. Call 321-304-0312 and we can describe similar jobs we have done.</p>`}
</div></section>

<section class="band"><div class="wrap narrow">
<h2>${h(base(s))} questions</h2>${faqHtml(s.faqs)}
</div></section>

<section class="band alt"><div class="wrap narrow">
<h2>Where we work</h2><p>We provide ${h(base(s).toLowerCase())} services in these Central Florida counties.</p>${areaChips()}
<h2 style="margin-top:28px">Other services</h2>
<ul class="chips">${others.map((o) => `<li><a href="/${o.slug}/">${h(o.name)}</a></li>`).join('')}</ul>
</div></section>
${ctaBand(est)}`;
  return layout(ctx, {
    path: `/${s.slug}/`,
    title: s.metaTitle,
    description: s.metaDescription,
    ld: [
      crumbsLd(ctx.url, crumbs),
      {
        '@context': 'https://schema.org', '@type': 'Service', name: s.title, serviceType: s.name, description: s.metaDescription,
        url: `${ctx.url}/${s.slug}/`, provider: { '@id': `${ctx.url}/#business` },
        areaServed: AREAS.map((a) => ({ '@type': 'AdministrativeArea', name: `${a.county} County, Florida` })),
      },
      faqLd(s.faqs),
    ],
    body,
    sticky: est,
    page: { type: 'service', service: s.slug, name: s.name },
  });
}

// ---------- Estimate form ----------
function fieldStep(f, i) {
  const type = f.type === 'multi' ? 'checkbox' : 'radio';
  return `<fieldset class="step${i === 0 ? ' on' : ''}" data-field="${f.id}" data-type="${f.type}">
<legend><h2>${h(f.label)}</h2></legend>${f.help ? `<p class="help">${h(f.help)}</p>` : ''}
<div class="opts">${f.options.map(([v, l]) => `<label class="opt"><input type="${type}" name="${f.id}" value="${h(v)}"><span>${h(l)}</span></label>`).join('')}</div>
<p class="err" data-err></p>
${f.type === 'multi' ? '<div class="actions"><button type="button" class="btn btn-g btn-block" data-next>Next</button></div>' : ''}
</fieldset>`;
}

export function estimateForm({ service, fields, photos, thanks, addressRequired = true, messageLabel = 'Anything else we should know (optional)' }) {
  return `<form class="q" id="est" data-service="${h(service)}" data-thanks="${h(thanks)}" data-photo-min="${photos.min}" data-photo-max="${photos.max}" novalidate>
<div class="progress" aria-hidden="true"><i data-bar></i></div>
<div class="stepbar"><button type="button" class="back" data-back hidden>Back</button><span data-count aria-live="polite">Step 1 of ${fields.length + 2 + (photos.max > 0 ? 1 : 0)}</span></div>
${fields.map(fieldStep).join('\n')}
<fieldset class="step" data-field="zip" data-type="zip">
<legend><h2>Project ZIP code</h2></legend>
<div class="field"><label for="zip">ZIP code</label><input id="zip" name="zip" inputmode="numeric" autocomplete="postal-code" maxlength="5"></div>
<p class="err" data-err></p>
<div class="note" data-out hidden>That ZIP code is outside our usual service area: Orange, Seminole, Volusia, Osceola, Lake and Brevard counties. Send your details anyway. We review every request and call you back.</div>
<div class="actions"><button type="button" class="btn btn-g btn-block" data-next>Next</button></div>
</fieldset>
${photos.max > 0 ? `<fieldset class="step" data-field="photos" data-type="photos">
<legend><h2>Add photos${photos.min ? '' : ' (optional)'}</h2></legend>
<p class="help">${h(photos.help || 'Photos help us price the job faster. Up to 5.')}</p>
<div class="photos" data-photos></div>
<label class="btn btn-o filebtn" data-add>Add photos<input type="file" accept="image/*" multiple data-file></label>
<p class="err" data-err></p>
<div class="actions"><button type="button" class="btn btn-g btn-block" data-next>Next</button></div>
</fieldset>` : ''}
<fieldset class="step" data-field="contact" data-type="contact">
<legend><h2>Where should we send your estimate</h2></legend>
<div class="field"><label for="name">Full name</label><input id="name" name="name" autocomplete="name" required></div>
<div class="field"><label for="phone">Phone</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required></div>
<div class="field"><label for="email">Email</label><input id="email" name="email" type="email" inputmode="email" autocomplete="email" required></div>
<div class="field"><label for="address">Project address${addressRequired ? '' : ' (optional)'}</label><input id="address" name="address" autocomplete="street-address"${addressRequired ? ' required' : ''}></div>
<div class="field"><label for="message">${h(messageLabel)}</label><textarea id="message" name="message" maxlength="2000"></textarea></div>
<p style="font-weight:700;margin:10px 0 4px">Best way to reach you</p>
<div class="inline">${[['call', 'Call'], ['email', 'Email']].map(([v, l], i) => `<label class="opt"><input type="radio" name="contactPref" value="${v}"${i === 0 ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>
<div class="hp" aria-hidden="true"><label for="company">Company</label><input id="company" name="company" tabindex="-1" autocomplete="off"></div>
<p class="err" data-err></p>
<div class="actions"><button type="submit" class="btn btn-g btn-block" data-submit>Get my free estimate</button></div>
<p class="consent">By submitting, you agree that ${h(SITE.businessName)} may call you at the number you gave and email you about your request and our services. Consent is not a condition of purchase. You can ask us to stop at any time.</p>
</fieldset>
</form>
<noscript><p class="note">This form needs JavaScript. Call <a href="${tel}">${h(SITE.phoneDisplay)}</a> or email <a href="mailto:${h(SITE.email)}">${h(SITE.email)}</a> for your estimate.</p></noscript>`;
}

export function estimatePage(ctx, s) {
  const body = `
<section class="band"><div class="wrap">
<div class="fwrap">
<h1 style="font-size:1.6rem">${h(s.form.heading)}</h1>
<p class="help">Free written estimate. About 2 minutes. Prefer to talk: call <a href="${tel}">${h(SITE.phoneDisplay)}</a>.</p>
${estimateForm({ service: s.slug, fields: s.form.fields, photos: s.form.photos, thanks: `/${s.slug}/thank-you/` })}
<p class="help" style="margin-top:14px"><a href="/${s.slug}/">Back to ${h(s.name.toLowerCase())} details</a></p>
</div></div></section>`;
  return layout(ctx, {
    path: `/${s.slug}/estimate/`,
    title: `${s.form.heading} | ${SITE.businessName}`,
    description: `Request a free ${s.name.toLowerCase()} estimate from ${SITE.businessName}. Answer a few questions and add photos.`,
    noindex: true,
    body,
    slim: true,
    sticky: '',
    page: { type: 'estimate', service: s.slug, name: s.name },
    extraScripts: ['/photos.js'],
  });
}

export function thankYouPage(ctx, { path, service, name, backHref, backLabel }) {
  const body = `
<section class="band"><div class="wrap narrow">
<h1>Your request is in</h1>
<p>Thank you. We received your ${h(name.toLowerCase())} details${service === 'general' ? '' : ' and photos'}.</p>
<h2>What happens next</h2>
<ol><li>We review your answers and photos.</li><li>We contact you ${h(SITE.callbackWindow)} using the method you picked.</li><li>You get a free written estimate. A site visit is set up if the job needs one.</li></ol>
<p>A confirmation email is on its way. Need us sooner: call <a href="${tel}">${h(SITE.phoneDisplay)}</a>.</p>
<div class="btns"><a class="btn btn-o" href="${backHref}">${h(backLabel)}</a><a class="btn btn-g" href="/">Back to home</a></div>
</div></section>`;
  return layout(ctx, {
    path,
    title: `Request received | ${SITE.businessName}`,
    description: 'Your estimate request was received.',
    noindex: true,
    body,
    slim: true,
    sticky: '',
    page: { type: 'thankyou', service },
  });
}

export function areasPage(ctx) {
  const crumbs = [['Home', '/'], ['Service Areas', '/service-areas/']];
  const body = `
<section class="hero"><div class="wrap">${crumbsHtml(crumbs)}
<h1>Service areas in Central Florida</h1>
<p class="lead">We provide pool renovation, demolition and concrete services in six counties. Pick your county to see the cities we cover.</p>
</div></section>
<section class="band"><div class="wrap"><div class="grid g3">
${AREAS.map((a) => `<article class="card"><h2 style="font-size:1.2rem"><a href="/service-areas/${a.slug}/" style="color:inherit;text-decoration:none">${h(a.county)} County</a></h2>
<p>${h(a.cities.slice(0, 6).join(', '))}${a.cities.length > 6 ? ' and more' : ''}.</p><div class="links"><a href="/service-areas/${a.slug}/">See ${h(a.county)} County</a></div></article>`).join('')}
</div></div></section>
${ctaBand('/#services')}`;
  return layout(ctx, {
    path: '/service-areas/',
    title: 'Service Areas: Orange, Seminole, Volusia & More | Revive',
    description: 'Revive Services works in Orange, Seminole, Volusia, Osceola, Lake and Brevard counties. Pool renovation, demolition and concrete. Free estimates.',
    ld: [crumbsLd(ctx.url, crumbs)],
    body,
    sticky: '/#services',
  });
}

export function countyPage(ctx, a) {
  const path = `/service-areas/${a.slug}/`;
  const crumbs = [['Home', '/'], ['Service Areas', '/service-areas/'], [`${a.county} County`, path]];
  const body = `
<section class="hero"><div class="wrap">${crumbsHtml(crumbs)}
<h1>Pool renovation, demolition and concrete in ${h(a.county)} County, FL</h1>
<p class="lead">${h(a.note)}</p>
<div class="btns"><a class="btn btn-g" href="#services">Get a free estimate</a><a class="btn btn-o" href="${tel}">Call ${h(SITE.phoneDisplay)}</a></div>
</div></section>
<section class="band" id="services"><div class="wrap">
<h2>Our services in ${h(a.county)} County</h2>${serviceCards()}
</div></section>
<section class="band alt"><div class="wrap narrow">
<h2>Cities we serve in ${h(a.county)} County</h2>
<ul class="chips">${a.cities.map((c) => `<li>${h(c)}</li>`).join('')}</ul>
${(() => {
    const local = projectsFor((p) => p.area === a.slug);
    const extra = AREA_PHOTOS[a.slug] || [];
    if (!local.length && !extra.length) return `<div class="placeholder">PLACEHOLDER: one or two real projects you finished in ${h(a.county)} County, with the city and a photo. Local project details are what make this page rank.</div>`;
    return `<h2 style="margin-top:28px">Recent work in ${h(a.county)} County</h2>${local.map((p) => `<h3>${h(p.title)}</h3><p>${h(p.summary)}</p>${gallery([p.cover, ...p.stages.at(-1)[1].slice(0, 2)])}${projectLinks([p])}`).join('')}${extra.length ? `${local.length ? `<h3>More work in ${h(a.county)} County</h3>` : ''}${gallery(extra)}` : ''}`;
  })()}
</div></section>
${ctaBand('#services')}`;
  return layout(ctx, {
    path,
    title: `${a.county} County Pool Renovation, Demolition & Concrete | Revive`,
    description: `Pool resurfacing, demolition and concrete in ${a.county} County, FL, including ${a.cities.slice(0, 3).join(', ')}. Free estimates. Call ${SITE.phoneDisplay}.`,
    ld: [crumbsLd(ctx.url, crumbs)],
    body,
    sticky: '#services',
  });
}

export function aboutPage(ctx) {
  const crumbs = [['Home', '/'], ['About', '/about/']];
  const body = `
<section class="hero"><div class="wrap">${crumbsHtml(crumbs)}<h1>About ${h(SITE.businessName)}</h1>
<p class="lead">A Central Florida contractor for pool renovation, demolition and concrete.</p></div></section>
<section class="band"><div class="wrap narrow">
<figure class="owner"><img src="/img/owner.webp" alt="Otis Wellon, owner of ${h(SITE.businessName)}, at a client's pool" width="600" height="682" loading="lazy" decoding="async"><figcaption><p class="owner-quote">"I'm Otis Wellon. I've worked in pool construction in Central Florida for over 20 years. I streamlined and simplified my process to cut out the middleman, and I pass the savings on to you."</p><p class="owner-name">Otis Wellon, owner</p></figcaption></figure>
<h2>How we work</h2>
<ul class="list"><li>${h(SITE.experience)}.</li><li>Every job gets a written scope and price before work starts.</li><li>We handle breakout, haul-off and the new work, so there is no gap between trades.</li><li>We leave the site clean and walk the finished job with you.</li></ul>
${SITE.license ? `<h2 style="margin-top:28px">License</h2><p>Florida license #${h(SITE.license)}.</p>` : ''}
</div></section>
${ctaBand('/#services')}`;
  return layout(ctx, {
    path: '/about/',
    title: `About Us | ${SITE.businessName}`,
    description: `${SITE.businessName} handles pool renovation, total and selective demolition, and concrete work across six Central Florida counties.`,
    ld: [crumbsLd(ctx.url, crumbs)],
    body,
    sticky: '/#services',
  });
}

export function contactPage(ctx) {
  const crumbs = [['Home', '/'], ['Contact', '/contact/']];
  const body = `
<section class="hero"><div class="wrap">${crumbsHtml(crumbs)}<h1>Contact ${h(SITE.businessName)}</h1>
<p class="lead">Call, email or send the form. Free estimates on every service.</p>
<p><a class="btn btn-g" href="${tel}">Call ${h(SITE.phoneDisplay)}</a></p>
<p>Email: <a href="mailto:${h(SITE.email)}" style="color:#fff">${h(SITE.email)}</a><br>Hours: ${h(SITE.hours)}</p>
</div></section>
<section class="band"><div class="wrap"><div class="fwrap">
<h2>Send us your project</h2>
${estimateForm({ service: 'general', fields: GENERAL_FORM.fields, photos: { min: 0, max: 5, help: 'Optional. Photos help us price the job faster.' }, thanks: '/contact/thank-you/', addressRequired: false, messageLabel: 'Tell us about the project' })}
</div></div></section>`;
  return layout(ctx, {
    path: '/contact/',
    title: `Contact Us | Free Estimates | ${SITE.businessName}`,
    description: `Call ${SITE.phoneDisplay} or send your project details for a free estimate on pool renovation, demolition or concrete in Central Florida.`,
    ld: [crumbsLd(ctx.url, crumbs)],
    body,
    sticky: '',
    page: { type: 'contact', service: 'general' },
    extraScripts: ['/photos.js'],
  });
}

export function privacyPage(ctx) {
  const body = `
<section class="band"><div class="wrap narrow">
<h1>Privacy policy</h1>
<!-- Owner: have an attorney review this policy. Update the date when it changes. -->
<p>Last updated: December 16, 2026</p>
<h2>What we collect</h2>
<p>When you request an estimate or book a date, we collect your name, phone number, email, project address, ZIP code, your answers about the project and any photos you upload. We also record the page that sent you to us, including advertising parameters such as UTM tags.</p>
<h2>How we use it</h2>
<p>We use your information to contact you about your project, prepare estimates, schedule work and send reminders. We do not sell your information.</p>
<h2>Cookies and advertising</h2>
<p>This site uses the Meta Pixel and the Meta Conversions API to measure our advertising. These tools use cookies and may share hashed contact details and page activity with Meta. You can control ad preferences in your Facebook and Instagram settings and in your browser.</p>
<h2>Calls, texts and email</h2>
<p>If you submit a form, you agree that we may contact you by phone, text or email about your project. Reply STOP to any text to opt out of texts.</p>
<h2>Service providers</h2>
<p>We store data with hosting, email and file storage providers that process it on our behalf.</p>
<h2>Your choices</h2>
<p>To see, correct or delete your information, email <a href="mailto:${h(SITE.email)}">${h(SITE.email)}</a> or call <a href="${tel}">${h(SITE.phoneDisplay)}</a>.</p>
</div></section>`;
  return layout(ctx, {
    path: '/privacy/',
    title: `Privacy Policy | ${SITE.businessName}`,
    description: `How ${SITE.businessName} collects and uses the information you send through this website.`,
    body,
    sticky: '',
  });
}

export function projectsPage(ctx) {
  const crumbs = [['Home', '/'], ['Projects', '/projects/']];
  const body = `
<section class="hero"><div class="wrap">${crumbsHtml(crumbs)}<h1>Recent projects</h1>
<p class="lead">Real jobs from our crews, photographed on site. Each project shows the work from start to finish.</p></div></section>
<section class="band"><div class="wrap">
${PROJECTS.map((p) => `<article><h2><a href="/projects/${p.slug}/">${h(p.title)}</a></h2><p>${h(p.summary)}</p>${gallery([p.cover, ...p.stages.at(-1)[1].slice(0, 2)])}${projectLinks([p])}</article>`).join('')}
</div></section>
${ctaBand('/#services')}`;
  return layout(ctx, {
    path: '/projects/',
    title: `Recent Projects | ${SITE.businessName}`,
    description: 'Before, during and after photos of real pool renovation, demolition and concrete jobs by Revive Services of Central Florida.',
    ld: [crumbsLd(ctx.url, crumbs)],
    body,
    sticky: '/#services',
  });
}

export function projectPage(ctx, p) {
  const path = `/projects/${p.slug}/`;
  const crumbs = [['Home', '/'], ['Projects', '/projects/'], [p.title, path]];
  const svc = SERVICES.find((s) => s.slug === p.service);
  const area = AREAS.find((a) => a.slug === p.area);
  const est = `/${svc.slug}/estimate/`;
  const body = `
<section class="hero"><div class="wrap">${crumbsHtml(crumbs)}<h1>${h(p.title)}, FL</h1>
<p class="lead">${h(p.summary)}</p>
<div class="btns"><a class="btn btn-g" href="${est}">Get a free estimate</a><a class="btn btn-o" href="${tel}">Call ${h(SITE.phoneDisplay)}</a></div>
</div></section>
<section class="band"><div class="wrap narrow">
<h2>What we did</h2><ul class="list">${p.scope.map((x) => `<li>${h(x)}</li>`).join('')}</ul>
</div></section>
${p.stages.map(([title, keys], i) => `<section class="band${i % 2 ? '' : ' alt'}"><div class="wrap"><h2>${h(title)}</h2>${gallery(keys)}</div></section>`).join('\n')}
<section class="band"><div class="wrap narrow">
<h2>Related</h2>
<ul class="chips"><li><a href="/${svc.slug}/">${h(svc.name)}</a></li>${p.service === 'pool-renovation' ? '<li><a href="/pool-resurfacing-special/">Pool resurfacing special</a></li>' : ''}${area ? `<li><a href="/service-areas/${area.slug}/">${h(area.county)} County</a></li>` : ''}<li><a href="/projects/">All projects</a></li></ul>
</div></section>
${ctaBand(est)}`;
  return layout(ctx, {
    path,
    title: `${p.title}, FL | Revive Services`,
    description: `${p.summary.split('. ').slice(0, 2).join('. ')}. Photos from start to finish.`.slice(0, 158),
    ld: [crumbsLd(ctx.url, crumbs)],
    body,
    sticky: est,
  });
}

export function notFoundPage(ctx) {
  const body = `<section class="band"><div class="wrap narrow"><h1>Page not found</h1>
<p>The page you asked for does not exist. Pick a service below or call <a href="${tel}">${h(SITE.phoneDisplay)}</a>.</p>
${serviceCards()}</div></section>`;
  return layout(ctx, { path: '/404/', title: `Page not found | ${SITE.businessName}`, description: 'Page not found.', noindex: true, body, sticky: '/#services' });
}
