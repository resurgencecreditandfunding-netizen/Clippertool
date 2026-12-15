// Finish and tile choices for the resurfacing special.
//
// To add your real samples: put a square photo of each sample board in
// public/img/finishes/ (about 600 x 600 px, JPEG or WebP) and set `img` to its
// file name. Until `img` is set, the picker shows the `swatch` color.
// `name` is what the customer sees and what lands on the lead record.
//
// Included in the offer price: white base finishes, and 6 x 6 tile (glossy or matte).
// Extra cost (`extra: true`): tinted finishes (gray, black, blue) and glass tile.
// The picker shows extras in their own group, marked "Extra cost", and the lead
// record and emails flag them so you quote them at the agreement visit.
//
// TEMPORARY: the names below are stand-ins. Replace them with the real
// Florida Gem and Marquis Marblite colors and the Tile Supply (Winter Park) tiles.

export const VISIT_DAYS_BEFORE = 3; // the agreement is signed in person this many days before the start date

export const FINISHES = [
  { key: 'f-white', name: 'White', swatch: '#eef1f2', img: null },
  { key: 'f-white-blue', name: 'White with blue accents', swatch: '#cfe6ee', img: null },
  { key: 'f-white-tan', name: 'White with tan accents', swatch: '#e8dfcf', img: null },
  { key: 'f-gray', name: 'Gray tint', swatch: '#8f9aa1', img: null, extra: true },
  { key: 'f-black', name: 'Black tint', swatch: '#2b3035', img: null, extra: true },
  { key: 'f-blue', name: 'Blue tint', swatch: '#3f88b8', img: null, extra: true },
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
