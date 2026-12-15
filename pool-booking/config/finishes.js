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
// `code`: the supplier's item code, when the customer-facing name is ours. Only you see it
// (lead emails to you, the admin page and the CSV export).
// The picker shows extras in their own group, marked "Extra cost", and the lead
// record and emails flag them so you quote them at the agreement visit.
//
// Finishes: Florida Gem Stucco quartz finishes. Swatch photos from the
// manufacturer's color chart, cropped into public/img/finishes/.
// Tiles: 6 x 6 porcelain from Tile Supply Inc. (Winter Park), cropped from their catalog.

export const GLASS_PER_SQFT = 32.5; // glass tile price per square foot, tile and installation
// Glass is priced as an upgrade: the customer pays only the difference over the included
// porcelain. Set this to what the included porcelain is worth per square foot installed,
// and the page shows the dollar difference. Until it is set, the page explains the credit
// without a number.
export const PORCELAIN_CREDIT_PER_SQFT = null;
export const TILE_LINE_HEIGHT_FT = 0.5; // a 6 inch tile line
export const TILE_LINE_MAX_FT = 110; // linear feet covered by the special

const money = (n) => '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(2));
// One sentence on glass pricing, used by the picker and the FAQ.
export function glassNote() {
  if (PORCELAIN_CREDIT_PER_SQFT == null) {
    return `Glass tile is an upgrade: you pay only the difference between glass (${money(GLASS_PER_SQFT)} per sq ft, tile and installation) and the porcelain already in your price. The owner measures and quotes it at your visit.`;
  }
  const diff = GLASS_PER_SQFT - PORCELAIN_CREDIT_PER_SQFT;
  const full = Math.round(diff * TILE_LINE_HEIGHT_FT * TILE_LINE_MAX_FT / 10) * 10;
  return `Glass tile is an upgrade: you pay only the difference over the porcelain already in your price, ${money(diff)} per sq ft. That is about ${money(full)} more for a full ${TILE_LINE_MAX_FT} linear foot tile line. The owner measures and confirms it at your visit.`;
}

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

// The first TILES_SHOWN show at once; the rest open with "See all tiles".
export const TILES_SHOWN = 9;

export const TILES = [
  // 6 x 6 porcelain from Tile Supply (Winter Park): included in the tile option.
  { key: 'ts-deep-water', name: 'Deep Water', swatch: '#091953', img: 'ts-deep-water.webp' },
  { key: 'ts-atlantico', name: 'Atlantico', swatch: '#081655', img: 'ts-atlantico.webp' },
  { key: 'ts-fusion-cobalt', name: 'Fusion Cobalt', swatch: '#28335e', img: 'ts-fusion-cobalt.webp' },
  { key: 'ts-indiano-arruzo', name: 'Indiano Arruzo', swatch: '#2f6e9c', img: 'ts-indiano-arruzo.webp' },
  { key: 'ts-gothic-aqua', name: 'Gothic Aqua', swatch: '#09607f', img: 'ts-gothic-aqua.webp' },
  { key: 'ts-gothic-blue', name: 'Gothic Blue', swatch: '#1f4171', img: 'ts-gothic-blue.webp' },
  { key: 'ts-gothic-spruce', name: 'Gothic Spruce', swatch: '#1c4555', img: 'ts-gothic-spruce.webp' },
  { key: 'ts-fusion-denim', name: 'Fusion Denim', swatch: '#1f3a56', img: 'ts-fusion-denim.webp' },
  { key: 'ts-star-orion', name: 'Star Orion', swatch: '#143442', img: 'ts-star-orion.webp' },
  { key: 'ts-lake-tahoe', name: 'Lake Tahoe', swatch: '#3c5d69', img: 'ts-lake-tahoe.webp' },
  { key: 'ts-lake-havasu', name: 'Lake Havasu', swatch: '#2f4952', img: 'ts-lake-havasu.webp' },
  { key: 'ts-gemini', name: 'Gemini', swatch: '#576d65', img: 'ts-gemini.webp' },
  { key: 'ts-georgiana', name: 'Georgiana', swatch: '#6c644e', img: 'ts-georgiana.webp' },
  { key: 'ts-himalaya-nepal', name: 'Himalaya Nepal', swatch: '#72756b', img: 'ts-himalaya-nepal.webp' },
  { key: 'ts-himalaya-tibet', name: 'Himalaya Tibet', swatch: '#47636d', img: 'ts-himalaya-tibet.webp' },
  { key: 'ts-mountain-alps', name: 'Mountain Alps', swatch: '#495766', img: 'ts-mountain-alps.webp' },
  { key: 'ts-ay-620', name: 'AY-620', swatch: '#153a54', img: 'ts-ay-620.webp' },
  { key: 'ts-ay-621', name: 'AY-621', swatch: '#1a5460', img: 'ts-ay-621.webp' },
  { key: 'ts-ay-622', name: 'AY-622', swatch: '#254341', img: 'ts-ay-622.webp' },
  { key: 'ts-ay-623', name: 'AY-623', swatch: '#4c585f', img: 'ts-ay-623.webp' },
  { key: 'ts-ay-624', name: 'AY-624', swatch: '#4c6275', img: 'ts-ay-624.webp' },
  { key: 'ts-bb-646', name: 'BB-646', swatch: '#334e60', img: 'ts-bb-646.webp' },
  { key: 'ts-bb-647', name: 'BB-647', swatch: '#1b3541', img: 'ts-bb-647.webp' },
  { key: 'ts-bb-648', name: 'BB-648', swatch: '#2c3531', img: 'ts-bb-648.webp' },
  { key: 'ts-mountain-rockies', name: 'Mountain Rockies', swatch: '#50564d', img: 'ts-mountain-rockies.webp' },
  { key: 'ts-mystic-blue', name: 'Mystic Blue', swatch: '#2a446c', img: 'ts-mystic-blue.webp' },
  { key: 'ts-pacifico-aqua', name: 'Pacifico Aqua', swatch: '#36797d', img: 'ts-pacifico-aqua.webp' },
  { key: 'ts-seabreeze-sky', name: 'Seabreeze Sky', swatch: '#325167', img: 'ts-seabreeze-sky.webp' },
  { key: 'ts-seabreeze-teal', name: 'Seabreeze Teal', swatch: '#254f63', img: 'ts-seabreeze-teal.webp' },
  { key: 'ts-timeless', name: 'Timeless', swatch: '#161f41', img: 'ts-timeless.webp' },
  { key: 'ts-torcello-lagoon', name: 'Torcello Lagoon', swatch: '#284a5c', img: 'ts-torcello-lagoon.webp' },
  { key: 'ts-venezia-lagoon', name: 'Venezia Lagoon', swatch: '#103157', img: 'ts-venezia-lagoon.webp' },
  { key: 'ts-rialto', name: 'Rialto', swatch: '#07264b', img: 'ts-rialto.webp' },
  { key: 'ts-villanova', name: 'Villanova', swatch: '#254e68', img: 'ts-villanova.webp' },
  { key: 'ts-waves-cobalt', name: 'Waves Cobalt', swatch: '#43727d', img: 'ts-waves-cobalt.webp' },
  // Glass mosaic sheets from Tile Supply: extra cost. Special order sheets are left out on purpose.
  { key: 'tsg-gw-823-48t5', name: 'Teal Amber Brick', code: 'GW-823-48T5', swatch: '#6c998b', img: 'tsg-gw-823-48t5.webp', extra: true, glass: true },
  { key: 'tsg-gw-8m-2348t5', name: 'Teal Amber Random', code: 'GW-8M-2348T5', swatch: '#699486', img: 'tsg-gw-8m-2348t5.webp', extra: true, glass: true },
  { key: 'tsg-ballad-1x1', name: 'Ballad 1x1', swatch: '#6b8fbb', img: 'tsg-ballad-1x1.webp', extra: true, glass: true },
  { key: 'tsg-ballad-1x2', name: 'Ballad 1x2', swatch: '#7391b8', img: 'tsg-ballad-1x2.webp', extra: true, glass: true },
  { key: 'tsg-bermuda-1x2', name: 'Bermuda 1x2', swatch: '#606981', img: 'tsg-bermuda-1x2.webp', extra: true, glass: true },
  { key: 'tsg-bermuda-random', name: 'Bermuda Random', swatch: '#576288', img: 'tsg-bermuda-random.webp', extra: true, glass: true },
  { key: 'tsg-gg-82323-b18', name: 'Aqua Blend 1x1', code: 'GG-82323-B18', swatch: '#6da7c2', img: 'tsg-gg-82323-b18.webp', extra: true, glass: true },
  { key: 'tsg-gg-82348-b18', name: 'Aqua Blend 1x2', code: 'GG-82348-B18', swatch: '#67a4c0', img: 'tsg-gg-82348-b18.webp', extra: true, glass: true },
  { key: 'tsg-gg-8m2348-b18', name: 'Aqua Blend Random', code: 'GG-8M2348-B18', swatch: '#5f9ab6', img: 'tsg-gg-8m2348-b18.webp', extra: true, glass: true },
  { key: 'tsg-magic-1x2', name: 'Magic 1x2', swatch: '#596168', img: 'tsg-magic-1x2.webp', extra: true, glass: true },
  { key: 'tsg-mystic-1x2', name: 'Mystic 1x2', swatch: '#51729a', img: 'tsg-mystic-1x2.webp', extra: true, glass: true },
  { key: 'tsg-sailboat-1x1', name: 'Sailboat 1x1', swatch: '#606361', img: 'tsg-sailboat-1x1.webp', extra: true, glass: true },
  { key: 'tsg-sailboat-1x2', name: 'Sailboat 1x2', swatch: '#5d615c', img: 'tsg-sailboat-1x2.webp', extra: true, glass: true },
];

const label = (x, suffix = '', internal = false) =>
  (x ? x.name + suffix + (internal && x.code ? ` [${x.code}]` : '') + (x.extra ? ' (extra cost)' : '') : '');
export const finishName = (k) => label(FINISHES.find((f) => f.key === k));
// internal = true adds the supplier code, for the owner only.
export const tileName = (k, suffix, internal) => label(TILES.find((t) => t.key === k), suffix, internal);
