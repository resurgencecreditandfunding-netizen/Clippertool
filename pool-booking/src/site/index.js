// Builds every website page once at startup.
import { SERVICES } from '../../config/services.js';
import { AREAS } from '../../config/areas.js';
import {
  homePage, servicePage, estimatePage, thankYouPage, areasPage, countyPage, aboutPage, contactPage, privacyPage, notFoundPage, projectsPage, projectPage,
} from './render.js';
import { PROJECTS } from '../../config/projects.js';
import { cardPage } from './card.js';

export function buildSite(ctx) {
  const pages = new Map(); // path -> { html, index }
  const add = (path, html, index = true) => pages.set(path, { html, index });

  add('/', homePage(ctx));
  for (const s of SERVICES) {
    add(`/${s.slug}/`, servicePage(ctx, s));
    add(`/${s.slug}/estimate/`, estimatePage(ctx, s), false);
    add(`/${s.slug}/thank-you/`, thankYouPage(ctx, { path: `/${s.slug}/thank-you/`, service: s.slug, name: s.name, backHref: `/${s.slug}/`, backLabel: `Back to ${s.name.toLowerCase()}` }), false);
  }
  add('/service-areas/', areasPage(ctx));
  for (const a of AREAS) add(`/service-areas/${a.slug}/`, countyPage(ctx, a));
  add('/projects/', projectsPage(ctx));
  for (const p of PROJECTS) add(`/projects/${p.slug}/`, projectPage(ctx, p));
  add('/about/', aboutPage(ctx));
  add('/contact/', contactPage(ctx));
  add('/contact/thank-you/', thankYouPage(ctx, { path: '/contact/thank-you/', service: 'general', name: 'project', backHref: '/', backLabel: 'See our services' }), false);
  add('/privacy/', privacyPage(ctx));
  add('/card/', cardPage(ctx), false); // digital business card: shared by link, kept out of search

  const today = new Date().toISOString().slice(0, 10);
  const indexable = [...pages.entries()].filter(([, p]) => p.index).map(([path]) => path);
  // The resurfacing special is served by the offer app; list it too while it is on.
  if (ctx.poolSpecialOn) indexable.push('/pool-resurfacing-special/');
  const prio = (p) => (p === '/' ? '1.0' : SERVICES.some((s) => p === `/${s.slug}/`) || p === '/pool-resurfacing-special/' ? '0.9' : '0.6');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexable.map((p) => `  <url><loc>${ctx.url}${p}</loc><lastmod>${today}</lastmod><priority>${prio(p)}</priority></url>`).join('\n')}
</urlset>
`;
  const robots = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /p/

Sitemap: ${ctx.url}/sitemap.xml
`;
  return { pages, sitemap, robots, notFound: notFoundPage(ctx), indexable };
}
