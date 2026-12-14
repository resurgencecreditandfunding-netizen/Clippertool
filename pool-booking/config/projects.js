// Real job photos and the projects they belong to.
// Images live in public/img/work/<file>-480|720|960.webp (stripped of GPS and camera data).
// To add a photo: convert it with the command in the README, add it to PHOTOS,
// then reference its key from a project, SERVICE_PHOTOS or AREA_PROJECTS.

export const PHOTOS = {
  'a-before': { file: 'pool-a-before-drained', alt: 'Drained pool and spa with a stained, worn interior surface before resurfacing', caption: 'Before: the drained pool with a worn, stained surface' },
  'a-spa-prep': { file: 'pool-a-spa-prep', alt: 'Drained spa and pool walls cleaned and prepped for a new finish', caption: 'Prep: spa and pool walls cleaned down for the new finish' },
  'a-spillway-rebar': { file: 'pool-a-spillway-rebar', alt: 'Spa spillway cut out with new rebar set in place before rebuilding', caption: 'Spa spillway cut out and new rebar set' },
  'a-spillway-form': { file: 'pool-a-spillway-form', alt: 'Spa spillway formed and filled with new concrete', caption: 'Spillway formed and rebuilt with new concrete' },
  'a-turtles': { file: 'pool-a-new-finish-turtles', alt: 'New pool finish applied with three sea turtle mosaics set in the floor', caption: 'New finish going on, with sea turtle mosaics set in the floor' },
  'a-steps': { file: 'pool-a-steps-finish', alt: 'Crew member finishing the new surface on curved pool steps', caption: 'Finishing the new surface on the steps' },
  'a-wall': { file: 'pool-a-wall-finish', alt: 'Close view of a freshly troweled pool wall below the waterline tile', caption: 'Fresh wall finish below the tile line' },
  'a-after-water': { file: 'pool-a-after-water', alt: 'Refilled pool with a smooth new finish under clear water', caption: 'After: refilled, with a smooth new finish' },
  'a-after-steps': { file: 'pool-a-after-steps', alt: 'Refilled pool steps with the new finish under clear water', caption: 'After: the steps under water' },
  'a-after-spa': { file: 'pool-a-after-spa', alt: 'Refilled spa with a new interior finish and brick coping', caption: 'After: the spa refilled' },
  'a-after-spa-floor': { file: 'pool-a-after-spa-floor', alt: 'Close view of the new spa floor finish and drain covers', caption: 'After: new spa floor and drain covers' },
  'b-after': { file: 'pool-b-after', alt: 'Finished screened-in pool with a new light interior finish', caption: 'Another finished pool' },
};

export const PROJECTS = [
  {
    slug: 'port-orange-pool-spa-renovation',
    title: 'Pool and spa renovation in Port Orange',
    city: 'Port Orange',
    area: 'volusia-county',
    service: 'pool-renovation',
    summary: 'A lakefront pool with an attached spa. The old surface was worn and stained, and the spa spillway was failing. We drained the pool, rebuilt the spillway and applied a new interior finish.',
    scope: [
      'Drained the pool and spa and prepped every surface.',
      'Cut out the failing spa spillway, set new rebar and rebuilt it with new concrete.',
      'Applied a new interior finish to the pool, spa and steps.',
      'Set three sea turtle mosaics in the pool floor.',
      'Refilled the pool and spa and started the water.',
    ],
    stages: [
      ['Before', ['a-before']],
      ['Prep and spillway repair', ['a-spa-prep', 'a-spillway-rebar', 'a-spillway-form']],
      ['New finish', ['a-turtles', 'a-steps', 'a-wall']],
      ['After', ['a-after-water', 'a-after-steps', 'a-after-spa', 'a-after-spa-floor']],
    ],
    cover: 'a-before',
  },
];

// Photos shown in the "projects" section of each service page. Empty = placeholder stays.
export const SERVICE_PHOTOS = {
  'pool-renovation': ['a-before', 'a-steps', 'a-after-water'],
  demolition: [],
  'selective-demolition': ['a-spillway-rebar', 'a-spillway-form'],
  concrete: [],
};

// Offer page hero (before, after).
export const OFFER_HERO = ['a-before', 'a-after-water'];

export const projectBySlug = (slug) => PROJECTS.find((p) => p.slug === slug);
