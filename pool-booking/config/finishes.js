// Finish and tile choices for the resurfacing special.
//
// To add your real samples: put a square photo of each sample board in
// public/img/finishes/ (about 600 x 600 px, JPEG or WebP) and set `img` to its
// file name. Until `img` is set, the picker shows the `swatch` color.
// `name` is what the customer sees and what lands on the lead record.
//
// Included in the offer price: white base finishes, and 6 x 6 tile (glossy or matte).
// Extra cost (`extra: true`): tinted base finishes and glass tile.
// `popular: true` shows a "Most popular" tag.
// The picker shows extras in their own group, marked "Extra cost", and the lead
// record and emails flag them so you quote them at the agreement visit.
//
// Finishes: Florida Gem Stucco quartz finishes. Swatch photos from the
// manufacturer's color chart, cropped into public/img/finishes/.
// Tiles: TEMPORARY stand-ins until the Tile Supply (Winter Park) photos arrive.

export const VISIT_DAYS_BEFORE = 3; // the agreement is signed in person this many days before the start date

export const FINISHES = [
  // White base: included in the offer price.
  { key: 'fg-sky-blue', name: 'Sky Blue', swatch: '#b9bcb6', img: 'fg-sky-blue.webp', popular: true },
  { key: 'fg-double-sky-blue', name: 'Double Sky Blue', swatch: '#b1bbbe', img: 'fg-double-sky-blue.webp', popular: true },
  { key: 'fg-blue-gem', name: 'Blue Gem', swatch: '#a8b7b9', img: 'fg-blue-gem.webp' },
  { key: 'fg-aqua-clear', name: 'Aqua Clear', swatch: '#adbfb1', img: 'fg-aqua-clear.webp' },
  { key: 'fg-aqua-gem', name: 'Aqua Gem', swatch: '#aebcb4', img: 'fg-aqua-gem.webp' },
  { key: 'fg-white-gem', name: 'White Gem', swatch: '#b7b4a3', img: 'fg-white-gem.webp' },
  { key: 'fg-bone-gem', name: 'Bone Gem', swatch: '#b9bdb0', img: 'fg-bone-gem.webp' },
  { key: 'fg-french-silver', name: 'French Silver', swatch: '#85837c', img: 'fg-french-silver.webp' },
  // Tinted base: extra cost.
  { key: 'fg-azure', name: 'Azure', swatch: '#4f8d9f', img: 'fg-azure.webp', extra: true },
  { key: 'fg-hawaiian', name: 'Hawaiian', swatch: '#66999d', img: 'fg-hawaiian.webp', extra: true },
  { key: 'fg-emerald-sea', name: 'Emerald Sea', swatch: '#8fae97', img: 'fg-emerald-sea.webp', extra: true },
  { key: 'fg-lagoon', name: 'Lagoon', swatch: '#3f3e3c', img: 'fg-lagoon.webp', extra: true },
];

export const TILES = [
  { key: 't-blue-gloss', name: '6 x 6 blue, glossy', swatch: '#2f7fb5', img: null },
  { key: 't-blue-matte', name: '6 x 6 blue, matte', swatch: '#3d7ea6', img: null },
  { key: 't-gray-matte', name: '6 x 6 gray, matte', swatch: '#7d8388', img: null },
  { key: 't-glass', name: 'Glass mosaic', swatch: '#4fb3b0', img: null, extra: true },
];

const label = (x, suffix = '') => (x ? x.name + suffix + (x.extra ? ' (extra cost)' : '') : '');
export const finishName = (k) => label(FINISHES.find((f) => f.key === k));
export const tileName = (k, suffix) => label(TILES.find((t) => t.key === k), suffix);
