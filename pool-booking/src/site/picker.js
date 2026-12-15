// Finish and tile picker for the resurfacing special (offer page step "finish").
import { FINISHES, TILES } from '../../config/finishes.js';
import { escapeHtml as h } from '../util.js';

const bg = (x) => (x.img ? `background-image:url(/img/finishes/${h(x.img)});` : '') + `--c:${h(x.swatch)}`;

const swatches = (list, kind) => list.map((x) => `<button type="button" class="swb${kind === 'tile' ? ' tl' : ''}" data-${kind}="${h(x.key)}" data-label="${h(x.name)}" data-img="${x.img ? `/img/finishes/${h(x.img)}` : ''}" data-c="${h(x.swatch)}" aria-pressed="false"><i style="${bg(x)}"></i><span>${h(x.name)}</span></button>`).join('');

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
        <div class="sw" id="swFinish">${swatches(FINISHES, 'finish')}</div>
        <div id="tilePick" hidden>
          <p class="lbl">Tile</p>
          <div class="sw" id="swTile">${swatches(TILES, 'tile')}</div>
        </div>
        <p class="hint" style="text-align:left">Screens show color differently. The owner brings the real samples to your agreement visit, and you can change your pick until then.</p>
        <p class="err" id="finishErr"></p>
        <div class="actions"><button type="button" class="btn btn-cta" id="finishNext" disabled>Pick a finish</button></div>
      </div>`;
}
