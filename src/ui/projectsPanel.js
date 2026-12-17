// The mayor's two building panels: the city's big projects on real plots and streets, and
// services ordered per district (the game finds a free plot in that district). Time stops while
// a panel is open.

import { PROJECTS, CONTRACTORS } from '../game/content/projects.js';
import { projectState, checkProject, projectDistrict } from '../game/projects.js';
import { toolBlocked, toolCost } from '../game/building.js';
import { DISTRICTS } from '../game/map.js';
import { TOOL_INFO } from '../game/texts.js';
import { formatEuro } from '../game/util.js';
import { openModal } from './modal.js';
import { escapeHtml } from './tooltip.js';

/** Services that can be ordered for a district. */
export const SERVICE_TYPES = ['kindergarten', 'school', 'highschool', 'faculty', 'clinic', 'police', 'firehouse', 'shop', 'inn', 'garage', 'bikes', 'apartments', 'flats', 'hall', 'factory'];

/** Pauses the game while a panel is open; returns the function that closes it. */
function paused(game, html) {
  const speed = game.state.speed;
  game.setSpeed(0);
  const modal = openModal(html);
  return {
    el: modal.el,
    close: () => {
      modal.close();
      if (speed > 0) game.setSpeed(speed);
    },
  };
}

export function openProjects(game, { onResult }) {
  const s = game.state;
  const money = (n) => formatEuro(n, { sign: true });
  const cards = PROJECTS.map((p) => {
    const r = projectState(s, p.id);
    const d = DISTRICTS[projectDistrict(p)];
    let action;
    if (r?.phase === 'done') action = '<span class="bp-done">✔ končano</span>';
    else if (r) action = `<span class="pj-status">🏗️ še ${r.left} mes.${r.annexes ? ` · aneksi: ${r.annexes}` : ''}</span>`;
    else {
      action = Object.entries(CONTRACTORS)
        .map(([key, c]) => {
          const check = checkProject(s, p.id, key);
          const label = key === 'cousin' ? `🤝 Bratranec · ${formatEuro(check.cost)}` : `📄 Razpis · ${formatEuro(check.cost)}`;
          const title = key === 'cousin' ? 'Ceneje, nekaj ostane na skrivnem računu – a zamude, aneksi in tveganje afere.' : c.name;
          return `<button class="pj-start${key === 'cousin' ? ' secondary' : ''}" data-id="${p.id}" data-c="${key}" ${check.ok ? '' : `disabled`} title="${escapeHtml(check.ok ? title : check.reason)}">${label}</button>`;
        })
        .join('');
    }
    return `<div class="pj-card${r?.phase === 'done' ? ' done' : ''}">
      <div class="pj-head"><span class="pj-icon">${p.icon}</span><div><b>${escapeHtml(p.name)}</b><div class="muted">${d ? d.name : ''} · ${p.months} mes. · ${money(p.monthly)}/mes</div></div></div>
      <p>${escapeHtml(p.desc)}</p>
      <div class="pj-actions">${action}</div>
    </div>`;
  }).join('');
  const { el, close } = paused(game, `<header><div class="kicker">Mestni projekti · igra je na pavzi</div><h3>Kaj bo mesto gradilo?</h3></header>
    <div class="body pj-list">${cards}</div>
    <footer><button id="pj-close" class="secondary">Zapri</button></footer>`);
  el.querySelector('#pj-close').addEventListener('click', close);
  el.querySelectorAll('.pj-start').forEach((b) =>
    b.addEventListener('click', () => {
      close();
      onResult(game.startProject(b.dataset.id, b.dataset.c));
    }),
  );
}

export function openServices(game, { onResult, district = null }) {
  let chosen = district ?? DISTRICTS[0].id;
  const render = () => {
    const s = game.state;
    const tabs = DISTRICTS.map((d) => `<button class="pj-district${d.id === chosen ? ' active' : ''}" data-d="${d.id}">${escapeHtml(d.name)}</button>`).join('');
    const tiles = SERVICE_TYPES.map((t) => {
      const info = TOOL_INFO[t];
      const blocked = toolBlocked(s, t);
      return `<button class="pj-service" data-t="${t}" ${blocked ? `disabled title="${escapeHtml(blocked.reason)}"` : `title="${escapeHtml(info.note || info.name)}"`}>
        <span class="pj-icon">${info.icon}</span><small>${escapeHtml(info.label || info.name)}</small><small class="muted">${formatEuro(toolCost(t))}</small></button>`;
    }).join('');
    return `<header><div class="kicker">Storitve po četrtih · igra je na pavzi</div><h3>Kaj potrebuje četrt?</h3></header>
      <div class="body"><div class="pj-districts">${tabs}</div><div class="pj-services">${tiles}</div></div>
      <footer><button id="pj-close" class="secondary">Zapri</button></footer>`;
  };
  const { el, close } = paused(game, render());
  const bind = () => {
    el.querySelector('#pj-close').addEventListener('click', close);
    el.querySelectorAll('.pj-district').forEach((b) =>
      b.addEventListener('click', () => {
        chosen = Number(b.dataset.d);
        el.innerHTML = render();
        bind();
      }),
    );
    el.querySelectorAll('.pj-service').forEach((b) =>
      b.addEventListener('click', () => {
        close();
        onResult(game.buildService(b.dataset.t, chosen));
      }),
    );
  };
  bind();
}
