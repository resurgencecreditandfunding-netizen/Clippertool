// Finish and tile picker for the resurfacing special (offer page step "finish").
import { FINISHES, TILES, TILES_SHOWN } from '../../config/finishes.js';
import { escapeHtml as h } from '../util.js';

// Small file for the swatch; the full one loads in the preview on tap.
const small = (img) => img.replace(/\.webp$/, '-sm.webp');
const bg = (x) => (x.img ? `background-image:url(/img/finishes/${h(small(x.img))});` : '') + `--c:${h(x.swatch)}`;

const swatches = (list, kind) => list.map((x) => `<button type="button" class="swb${kind === 'tile' ? ' tl' : ''}" data-${kind}="${h(x.key)}" data-label="${h(x.name)}${kind === 'tile' ? ' tile' : ''}${x.extra ? ' (upgrade)' : ''}" data-img="${x.img ? `/img/finishes/${h(x.img)}` : ''}" data-c="${h(x.swatch)}"${x.glass ? ' data-glass="1"' : ''} aria-pressed="false"><i style="${bg(x)}"></i><span>${h(x.name)}</span>${x.special ? '<em>Special order</em>' : x.extra ? '<em>Upgrade</em>' : x.popular ? '<em>Most popular</em>' : ''}</button>`).join('');

const group = (list, kind, inc, ext, shown = 0) => {
  const a = list.filter((x) => !x.extra), b = list.filter((x) => x.extra);
  const more = shown && a.length > shown;
  return `<p class="sub">${inc}</p><div class="sw">${swatches(more ? a.slice(0, shown) : a, kind)}</div>`
    + (more ? `<div class="sw sw-more" id="${kind}More" hidden>${swatches(a.slice(shown), kind)}</div><button type="button" class="mk-all" data-more="${kind}More">See all ${a.length} tiles</button>` : '')
    + (b.length && shown ? `<p class="sub">${ext}</p><div class="sw sw-more" id="${kind}Extra" hidden>${swatches(b, kind)}</div><button type="button" class="mk-all" data-more="${kind}Extra">Show ${b.length} glass tile upgrades</button>` : '')
    + (b.length && !shown ? `<p class="sub">${ext}</p><div class="sw">${swatches(b, kind)}</div>` : '');
};

export function finishPicker() {
  return `<div class="step" data-step="finish">
        <h3 id="finishTitle">Pick your finish</h3>
        <div class="mock" id="mock" aria-hidden="true">
          <div class="mk-coping"></div>
          <div class="mk-tile" id="mkTile"></div>
          <div class="mk-finish" id="mkFinish"></div>
          <div class="mk-water"></div>
        </div>
        <p class="mk-label" id="mkLabel" aria-live="polite">Tap a color to see it</p>
        <div class="mk-view" role="group" aria-label="Preview">
          <button type="button" class="mk-v" data-view="wet" aria-pressed="true">Under water</button>
          <button type="button" class="mk-v" data-view="dry" aria-pressed="false">Dry sample</button>
        </div>
        <p class="lbl">Quartz finish</p>
        ${group(FINISHES, 'finish', 'Included in your price: white base quartz', 'Tinted base quartz: an upgrade. The owner gives you the difference at your visit.')}
        <div id="tilePick" hidden>
          <p class="lbl">Tile</p>
          ${group(TILES, 'tile', 'Included: 6 x 6 porcelain tile', 'Glass tile: an upgrade. The owner gives you the difference at your visit.' + (TILES.some((t) => t.special) ? ' Special order sheets take longer to arrive, so pick a second choice with them.' : ''), TILES_SHOWN)}
          ${TILES.some((t) => t.extra) ? '' : '<p class="sub">Glass tile is also available as an upgrade. Ask at your visit.</p>'}
          <div class="tile2" id="tile2Box" hidden>
            <label class="lbl" for="tile2">Second choice tile (recommended)</label>
            <p class="sub">This tile is imported, and tariffs and shipping delays can change what is in stock by your start date. If your first pick is not available, we tell you before ordering and use your second choice.</p>
            <select id="tile2"><option value="">No second choice</option>${TILES.map((t) => `<option value="${h(t.key)}">${h(t.name)}${t.extra ? ' (upgrade)' : ''}${t.special ? ' (special order)' : ''}</option>`).join('')}</select>
          </div>
        </div>
        <p class="hint" style="text-align:left">Florida Gem Stucco quartz finishes: 20-year manufacturer material warranty, plus our 1-year labor warranty. Screens show color differently. The owner brings the real samples to your agreement visit, and you can change your pick until then.</p>
        <p class="err" id="finishErr"></p>
        <div class="actions"><button type="button" class="btn btn-cta" id="finishNext" disabled>Pick a finish</button></div>
      </div>`;
}
