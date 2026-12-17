// The mayor's two building panels: the city's big projects on real plots and streets, and
// services ordered per district (the game finds a free plot in that district). Time stops while
// a panel is open.

import { PROJECTS, CONTRACTORS, STAGES } from '../game/content/projects.js';
import { projectState, checkProject, projectDistrict, buildMonths, monthsLeft, projectProgress, checkRush, nightCost, electionBonusActive } from '../game/projects.js';
import { CONFIG } from '../config.js';
import { toolBlocked, toolCost } from '../game/building.js';
import { DISTRICTS } from '../game/map.js';
import { traitsOf, wantsMet, projectFans } from '../game/districts.js';
import { graffitiCount, cleanCost } from '../game/streetLife.js';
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

/**
 * `focus`: a project id to scroll to and highlight (when opened from a map pin).
 * `onLocate(id)`: the 📍 button – show the project on the map.
 * `onToggle(open)`: the panel opened or closed (the map then shows the planned streets).
 */
export function openProjects(game, { onResult, focus = null, onLocate = null, onToggle = null }) {
  const s = game.state;
  const money = (n) => formatEuro(n, { sign: true });
  const card = (p) => {
    const r = projectState(s, p.id);
    const d = DISTRICTS[projectDistrict(p)];
    let action;
    let progress = '';
    if (r?.phase === 'done') action = '<span class="bp-done">✔ končano</span>';
    else if (r) {
      // A building site: how far it is, and the ways to hurry it.
      const rush = checkRush(s, p.id);
      progress = `<div class="pj-progress"><i style="width:${Math.round(projectProgress(r) * 100)}%"></i></div>
        <div class="muted">${p.kind === 'small' ? '🏗️ gradnja' : STAGES[r.stage || 0]} · še ${monthsLeft(r)} mes.${r.annexes ? ` · aneksi: ${r.annexes}` : ''}</div>`;
      action = `<button class="pj-night secondary${r.night ? ' active' : ''}" data-night="${p.id}" title="Hitreje, a sosedje ne spijo (sreča v okolici ${CONFIG.projects.nightGloom}/mes)">🌙 Nočne izmene ${r.night ? 'ON' : 'OFF'} · ${formatEuro(nightCost(p))}/mes</button>
        <button class="pj-rush secondary" data-rush="${p.id}" ${rush.ok ? '' : 'disabled'} title="${escapeHtml(rush.ok ? `${rush.months} mes. prej` : rush.reason)}">📝 Aneks za nadure · ${formatEuro(rush.cost || 0)}</button>`;
    } else {
      action = Object.entries(CONTRACTORS)
        .map(([key, c]) => {
          const check = checkProject(s, p.id, key);
          const label = key === 'cousin' ? `🤝 Bratranec · ${formatEuro(check.cost)}` : `📄 Razpis · ${formatEuro(check.cost)}`;
          const title = key === 'cousin' ? 'Ceneje, nekaj ostane na skrivnem računu – a zamude, aneksi in tveganje afere.' : c.name;
          return `<button class="pj-start${key === 'cousin' ? ' secondary' : ''}" data-id="${p.id}" data-c="${key}" ${check.ok ? '' : `disabled`} title="${escapeHtml(check.ok ? title : check.reason)}">${label}</button>`;
        })
        .join('');
    }
    // Which districts will cheer and which will hang banners when it's done.
    const fans = projectFans(p.id);
    const crowd = [fans.likes.length ? `👍 ${fans.likes.join(', ')}` : '', fans.dislikes.length ? `👎 ${fans.dislikes.join(', ')}` : ''].filter(Boolean).join(' · ');
    return `<div class="pj-card${r?.phase === 'done' ? ' done' : ''}${p.id === focus ? ' focus' : ''}" data-card="${p.id}">
      <div class="pj-head"><span class="pj-icon">${p.icon}</span><div><b>${escapeHtml(p.name)}</b><div class="muted">${d ? d.name : ''} · ${buildMonths(p)} mes. · ${money(p.monthly)}/mes</div></div></div>
      <p>${escapeHtml(p.desc)}</p>
      ${crowd ? `<div class="pj-fans muted">${escapeHtml(crowd)}</div>` : ''}
      ${progress}
      <div class="pj-actions">${onLocate ? `<button class="pj-locate secondary" data-locate="${p.id}" title="Pokaži na zemljevidu">📍</button>` : ''}${action}</div>
    </div>`;
  };
  const big = PROJECTS.filter((p) => p.kind !== 'small').map(card).join('');
  const small = PROJECTS.filter((p) => p.kind === 'small').map(card).join('');
  const election = electionBonusActive(s) ? `<p class="pj-hint">🗳️ Volitve so blizu: kar odprete zdaj, šteje dvojno.</p>` : '';
  const { el, close } = paused(game, `<header><div class="kicker">Mestni projekti · igra je na pavzi</div><h3>Kaj bo mesto gradilo?</h3></header>
    <div class="body pj-list">${election}${big}<div class="pj-section">⚡ Hitri projekti · mesec ali dva</div>${small}</div>
    <footer><button id="pj-close" class="secondary">Zapri</button></footer>`);
  onToggle?.(true);
  const done = () => {
    close();
    onToggle?.(false);
  };
  el.querySelector('#pj-close').addEventListener('click', done);
  el.querySelectorAll('.pj-start').forEach((b) =>
    b.addEventListener('click', () => {
      done();
      onResult(game.startProject(b.dataset.id, b.dataset.c));
    }),
  );
  el.querySelectorAll('.pj-night').forEach((b) =>
    b.addEventListener('click', () => {
      done();
      onResult(game.toggleNightShift(b.dataset.night));
    }),
  );
  el.querySelectorAll('.pj-rush').forEach((b) =>
    b.addEventListener('click', () => {
      done();
      onResult(game.rushProject(b.dataset.rush));
    }),
  );
  el.querySelectorAll('.pj-locate').forEach((b) =>
    b.addEventListener('click', () => {
      done();
      onLocate(b.dataset.locate);
    }),
  );
  if (focus) el.querySelector(`[data-card="${focus}"]`)?.scrollIntoView({ block: 'center' });
}

export function openServices(game, { onResult, district = null }) {
  let chosen = district ?? DISTRICTS[0].id;
  const render = () => {
    const s = game.state;
    const tabs = DISTRICTS.map((d) => `<button class="pj-district${d.id === chosen ? ' active' : ''}" data-d="${d.id}">${escapeHtml(d.name)}</button>`).join('');
    const traits = traitsOf(chosen);
    const met = wantsMet(s)[chosen];
    const tiles = SERVICE_TYPES.map((t) => {
      const info = TOOL_INFO[t];
      const blocked = toolBlocked(s, t);
      const wanted = t === traits.wants && !met;
      return `<button class="pj-service${wanted ? ' wanted' : ''}" data-t="${t}" ${blocked ? `disabled title="${escapeHtml(blocked.reason)}"` : `title="${escapeHtml(info.note || info.name)}"`}>
        <span class="pj-icon">${info.icon}</span><small>${escapeHtml(info.label || info.name)}</small><small class="muted">${formatEuro(toolCost(t))}</small></button>`;
    }).join('');
    return `<header><div class="kicker">Storitve po četrtih · igra je na pavzi</div><h3>Kaj potrebuje četrt?</h3></header>
      <div class="body"><div class="pj-districts">${tabs}</div>
        ${traits.motto ? `<p class="pj-motto">${escapeHtml(traits.motto)} ${traits.wants ? `<b>${met ? '✔ Želja izpolnjena' : `⭐ Želijo si: ${escapeHtml(TOOL_INFO[traits.wants].name)}`}</b>` : ''}</p>` : ''}
        <div class="pj-services">${tiles}</div>
        ${graffitiCount(s, chosen) ? `<button class="pj-clean secondary" ${s.budget < cleanCost(s, chosen) ? 'disabled' : ''}>🧽 Očisti grafite (${graffitiCount(s, chosen)}) · ${formatEuro(cleanCost(s, chosen))}</button>` : ''}</div>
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
    el.querySelector('.pj-clean')?.addEventListener('click', () => {
      close();
      onResult(game.cleanGraffiti(chosen));
    });
    el.querySelectorAll('.pj-service').forEach((b) =>
      b.addEventListener('click', () => {
        close();
        onResult(game.buildService(b.dataset.t, chosen));
      }),
    );
  };
  bind();
}
