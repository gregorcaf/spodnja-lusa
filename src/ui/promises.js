// Campaign promises: when the campaign starts, the mayor picks up to three (the game waits).

import { CONFIG } from '../config.js';
import { openModal } from './modal.js';
import { escapeHtml } from './tooltip.js';

export function showPromises(offer, onDone) {
  const max = CONFIG.campaign.maxPromises;
  const items = offer
    .map((p, i) => `<label class="promise"><input type="checkbox" value="${i}"><span>${p.icon} ${escapeHtml(p.label)}</span></label>`)
    .join('');
  const { el, close } = openModal(
    `<header><div class="kicker">Volilna kampanja · igra je na pavzi</div><h3>Kaj boste obljubili?</h3></header>
     <div class="body">
       <p>Izberite do ${max} obljube. Danes prinesejo podporo, preverili pa jih bodo ob naslednjih volitvah – davek in dolg že sproti.</p>
       <div class="promise-list">${items}</div>
     </div>
     <footer><button id="pr-none" class="secondary">Brez obljub</button><button id="pr-ok">Obljubi</button></footer>`,
    { className: 'dilemma' },
  );
  const boxes = [...el.querySelectorAll('input')];
  // No more than `max` ticks.
  const limit = () => {
    const n = boxes.filter((b) => b.checked).length;
    for (const b of boxes) b.disabled = !b.checked && n >= max;
  };
  boxes.forEach((b) => b.addEventListener('change', limit));
  const finish = (picks) => {
    close();
    onDone(picks);
  };
  el.querySelector('#pr-ok').addEventListener('click', () => finish(boxes.filter((b) => b.checked).map((b) => Number(b.value))));
  el.querySelector('#pr-none').addEventListener('click', () => finish([]));
}
