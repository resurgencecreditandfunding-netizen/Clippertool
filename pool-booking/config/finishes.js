// Finish and tile choices for the resurfacing special.
//
// To add your real samples: put a square photo of each sample board in
// public/img/finishes/ (about 600 x 600 px, JPEG or WebP) and set `img` to its
// file name. Until `img` is set, the picker shows the `swatch` color.
// `name` is what the customer sees and what lands on the lead record.
//
// TEMPORARY: the entries below are stand-ins. Replace them with your actual
// quartz colors and tile lines before launch.

export const VISIT_DAYS_BEFORE = 3; // the agreement is signed in person this many days before the start date

export const FINISHES = [
  { key: 'q-light-blue', name: 'Light blue quartz', swatch: '#9fd3e6', img: null },
  { key: 'q-medium-blue', name: 'Medium blue quartz', swatch: '#4f9fc7', img: null },
  { key: 'q-dark-blue', name: 'Dark blue quartz', swatch: '#245e86', img: null },
  { key: 'q-tan', name: 'Tan quartz', swatch: '#cdb68f', img: null },
  { key: 'q-white', name: 'White quartz', swatch: '#e9eef0', img: null },
  { key: 'q-gray', name: 'Gray quartz', swatch: '#8f9aa1', img: null },
];

export const TILES = [
  { key: 't-blue-glass', name: 'Blue glass mosaic', swatch: '#2f7fb5', img: null },
  { key: 't-aqua-blend', name: 'Aqua blend mosaic', swatch: '#4fb3b0', img: null },
  { key: 't-gray-stone', name: 'Gray stone', swatch: '#7d8388', img: null },
  { key: 't-white', name: 'White porcelain', swatch: '#f1f1ee', img: null },
];

export const finishName = (k) => FINISHES.find((f) => f.key === k)?.name || '';
export const tileName = (k) => TILES.find((t) => t.key === k)?.name || '';
