/**
 * components.js — herbruikbare stukjes interface.
 *
 * Alles wat de gebruiker aanraakt is minimaal 44px hoog (Apple's richtlijn),
 * en elke psychologische term kan een info-knopje krijgen dat de uitleg uit
 * de catalogus toont. Zo hoef je nooit te onthouden wat een modus ook alweer was.
 */

import { esc, attr, naarLokaleInput, vanLokaleInput, pad2 } from '../core/util.js';
import * as nav from '../core/nav.js';

/* ------------------------------------------------------------------ ICONEN */

export const ico = {
  vandaag: on => svg(`<path d="M4 7h16M4 12h11M4 17h7"/>`, on),
  analyse: on => svg(`<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>`, on),
  logboek: on => svg(`<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>`, on),
  instel:  on => svg(`<circle cx="12" cy="12" r="3"/><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6l1.4 1.4m10 10 1.4 1.4m0-12.8-1.4 1.4m-10 10-1.4 1.4"/>`, on),
  sluit:   () => svg(`<path d="M6 6l12 12M18 6L6 18"/>`),
  terug:   () => svg(`<path d="M15 6l-6 6 6 6"/>`),
  plus:    () => svg(`<path d="M12 5v14M5 12h14"/>`),
  vink:    () => svg(`<path d="M4 12l5 5L20 6"/>`),
  wolk:    () => svg(`<path d="M18 16.5a3.5 3.5 0 00-.5-6.96A5.5 5.5 0 006.5 11 4 4 0 007 19h11a3.5 3.5 0 000-2.5z"/>`),
  prullen: () => svg(`<path d="M4 7h16M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2m2 0-1 13a1 1 0 01-1 1H8a1 1 0 01-1-1L6 7"/>`),
  chevron: () => svg(`<path d="M6 9l6 6 6-6"/>`),
};

function svg(inner, dik) {
  return `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="${dik ? 2.1 : 1.7}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
}

export function kompasMerk(px) {
  const s = px || 26;
  return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="9.5" stroke="var(--accent)" stroke-width="1.3"/>
    <path d="M12 4.5 L14 11.4 L12 19.5 L10 11.4 Z" fill="var(--accent)"/>
    <path d="M4.5 12 L11.4 10 L19.5 12 L11.4 14 Z" fill="var(--accent)" opacity="0.42"/>
    <circle cx="12" cy="12" r="1.5" fill="#fff"/>
  </svg>`;
}

/* ----------------------------------------------------------------- TOOLTIP */

let tipOpen = false;

/** Info-knopje achter een label. Toont de uitleg in een klein venster. */
export function infoKnop(titel, uitleg) {
  if (!uitleg) return '';
  const t = encodeURIComponent(titel || '');
  const u = encodeURIComponent(uitleg);
  return `<button type="button" class="info" aria-label="Uitleg bij ${attr(titel)}"
    onclick="event.stopPropagation();window.__tip('${t}','${u}')">i</button>`;
}

export function toonTip(titelEnc, uitlegEnc) {
  if (tipOpen) return;
  tipOpen = true;
  const titel = decodeURIComponent(titelEnc);
  const uitleg = decodeURIComponent(uitlegEnc);
  const el = document.createElement('div');
  el.className = 'tip-backdrop';
  el.innerHTML = `<div class="tip" role="dialog" aria-modal="true">
      <h4>${esc(titel)}</h4>
      <p>${esc(uitleg)}</p>
      <button class="btn btn-quiet" type="button">Duidelijk</button>
    </div>`;
  const weg = () => { el.remove(); tipOpen = false; };
  // Terugknop en achtergrond-tik sluiten allebei via dezelfde route.
  el.addEventListener('click', ev => { if (ev.target === el) nav.terug(); });
  el.querySelector('button').addEventListener('click', () => nav.terug());
  document.body.appendChild(el);
  nav.duw('tip', weg);
}

/* -------------------------------------------------------------- WANNEER */

/**
 * Datum- en tijdkiezer voor het moment van de gebeurtenis zelf.
 * De snelkeuzes vangen 90% van de gevallen af; de picker is er voor de rest.
 */
export function wanneerVeld(isoWaarde, opChange) {
  const id = 'when_' + Math.random().toString(36).slice(2, 8);
  window['__when_' + id] = opChange;
  const keuzes = [
    ['nu', 'Nu', 0],
    ['1u', '1 uur geleden', 60],
    ['3u', 'Vanochtend', null],
    ['gis', 'Gisteravond', null],
  ];
  return `<div class="when" data-when="${id}">
    <label style="display:flex;align-items:center;font-size:14px;font-weight:550;margin-bottom:7px">
      Wanneer gebeurde dit?
      ${infoKnop('Moment van de gebeurtenis', 'Leg vast wanneer het écht gebeurde, niet wanneer je het invult. Daardoor kloppen je dagritme en je patronen ook als je iets later logt.')}
    </label>
    <div class="when-quick">
      ${keuzes.map(([k, lbl]) => `<button type="button" data-q="${k}" onclick="window.__whenQuick('${id}','${k}')">${esc(lbl)}</button>`).join('')}
    </div>
    <input type="datetime-local" id="${id}" value="${attr(naarLokaleInput(isoWaarde))}"
      max="${attr(naarLokaleInput(new Date().toISOString()))}"
      oninput="window.__whenInput('${id}')">
  </div>`;
}

export function whenQuick(id, keuze) {
  const d = new Date();
  if (keuze === '1u') d.setHours(d.getHours() - 1);
  else if (keuze === '3u') d.setHours(9, 0, 0, 0);
  else if (keuze === 'gis') { d.setDate(d.getDate() - 1); d.setHours(20, 0, 0, 0); }
  const inp = document.getElementById(id);
  if (inp) {
    inp.value = naarLokaleInput(d.toISOString());
    whenInput(id, keuze);
  }
}

export function whenInput(id, actieveKnop) {
  const inp = document.getElementById(id);
  if (!inp) return;
  const iso = vanLokaleInput(inp.value);
  const wrap = document.querySelector(`[data-when="${id}"]`);
  if (wrap) {
    wrap.querySelectorAll('.when-quick button').forEach(b => {
      b.classList.toggle('on', !!actieveKnop && b.dataset.q === actieveKnop);
    });
  }
  const fn = window['__when_' + id];
  if (fn && iso) fn(iso);
}

/* ----------------------------------------------------------------- CHIPS */

/**
 * Keuzeknop uit de catalogus. Toont label, optioneel een subregel, en een
 * info-knopje met de uitleg.
 */
export function chip(item, gekozen, onclick, opties) {
  opties = opties || {};
  const sub = opties.sub !== undefined ? opties.sub : '';
  const fam = item.familie ? ` data-fam="${attr(item.familie)}"` : '';
  const kleur = opties.calm && gekozen ? 'on-calm' : (gekozen ? 'on' : '');
  const uitleg = opties.geenInfo ? '' : infoKnop(item.label, item.uitleg);
  // Het info-knopje staat NAAST de chip, niet erin: een button in een button is
  // ongeldige HTML en wordt door browsers uit elkaar getrokken.
  return `<div class="chip-wrap">
    <button type="button" class="chip ${kleur}${uitleg ? ' met-info' : ''}"${fam}
      onclick="${onclick}" aria-pressed="${gekozen ? 'true' : 'false'}">
      <span class="chip-label">${esc(item.label)}</span>
      ${sub ? `<span class="chip-sub">${esc(sub)}</span>` : ''}
    </button>
    ${uitleg}
  </div>`;
}

/** Eenvoudige chip zonder catalogus-item. */
export function simpelChip(label, gekozen, onclick, sub, uitleg) {
  return chip({ label, uitleg }, gekozen, onclick, { sub });
}

/* --------------------------------------------------------------- SLIDER */

/**
 * Schuifregelaar met uitleg en benoemde uiteinden.
 * De gevulde balk links van de knop maakt de waarde in één oogopslag leesbaar.
 */
export function slider(meting, waarde, onInput, opties) {
  opties = opties || {};
  const min = opties.min !== undefined ? opties.min : 0;
  const max = opties.max !== undefined ? opties.max : 10;
  const v = waarde === null || waarde === undefined ? Math.round((min + max) / 2) : waarde;
  const pct = ((v - min) / (max - min)) * 100;
  const id = 'sl_' + meting.id;
  return `<div class="slider-row">
    <div class="slider-head">
      <span class="lbl">${esc(meting.label)}${infoKnop(meting.label, meting.uitleg)}</span>
      <span class="val" id="${id}_v">${v}${opties.eenheid || ''}</span>
    </div>
    <input type="range" id="${id}" min="${min}" max="${max}" step="${opties.step || 1}" value="${v}"
      style="--pct:${pct}%"
      oninput="window.__slider('${id}', this.value, ${max}, ${min}, '${attr(opties.eenheid || '')}');${onInput}">
    <div class="slider-ends"><span>${esc(meting.laag || '')}</span><span>${esc(meting.hoog || '')}</span></div>
  </div>`;
}

export function sliderUpdate(id, waarde, max, min, eenheid) {
  const el = document.getElementById(id);
  const lbl = document.getElementById(id + '_v');
  if (el) el.style.setProperty('--pct', ((waarde - min) / (max - min)) * 100 + '%');
  if (lbl) lbl.textContent = waarde + (eenheid || '');
}

/* ---------------------------------------------------------------- SHEET */

let sheetSluiter = null;

/** Onderblad, zoals iOS het gebruikt. Sluit op achtergrond-tik of de kruisknop. */
export function openSheet(titel, html, opSluit) {
  sluitSheet();
  const el = document.createElement('div');
  el.className = 'sheet-backdrop';
  el.id = 'sheet-root';
  el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${attr(titel)}">
      <div class="grabber"></div>
      <div class="sheet-head">
        <h3>${esc(titel)}</h3>
        <button class="iconbtn" type="button" aria-label="Sluiten" onclick="window.__dichtSheet()">${ico.sluit()}</button>
      </div>
      <div class="sheet-body" id="sheet-body">${html}</div>
    </div>`;
  el.addEventListener('click', ev => { if (ev.target === el) nav.terug(); });
  document.body.appendChild(el);
  sheetSluiter = opSluit || null;
  // De terugknop van Android sluit het blad in plaats van de app.
  nav.duw('sheet', () => {
    if (sheetTerug && sheetTerug() === false) return false;   // wizard: stap terug
    sluitSheet();
    return true;
  });
}

/** Laat een blad zelf bepalen wat de terugknop doet (bijv. een stap terug). */
let sheetTerug = null;
export function zetSheetTerug(fn) { sheetTerug = fn; }

export function verversSheet(html) {
  const body = document.getElementById('sheet-body');
  if (body) body.innerHTML = html;
}

/** Alleen de UI opruimen. Voor de gebruikersroute: gebruik dichtSheet(). */
export function sluitSheet() {
  const el = document.getElementById('sheet-root');
  if (el) el.remove();
  sheetTerug = null;
  if (sheetSluiter) { const f = sheetSluiter; sheetSluiter = null; f(); }
}

/** Sluit het blad langs de geschiedenis, zodat de terugknop in de pas blijft. */
export function dichtSheet() {
  if (nav.heeft('sheet')) nav.terug();
  else sluitSheet();
}

/* ---------------------------------------------------------------- TOAST */

export function toast(bericht, soort) {
  let box = document.querySelector('.toasts');
  if (!box) {
    box = document.createElement('div');
    box.className = 'toasts';
    document.body.appendChild(box);
  }
  const el = document.createElement('div');
  el.className = 'toast' + (soort ? ' ' + soort : '');
  el.textContent = bericht;
  box.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 300);
  }, 2600);
}

/* ------------------------------------------------------------ FOUTBALK */

export function toonFout(bericht) {
  let el = document.getElementById('errbar');
  if (!el) {
    el = document.createElement('div');
    el.id = 'errbar';
    el.className = 'errbar';
    document.body.appendChild(el);
  }
  el.innerHTML = `<div style="flex:1">
      <div class="t">Er ging iets mis</div>
      <div class="m">${esc(String(bericht).slice(0, 240))}</div>
    </div>
    <button class="iconbtn" style="color:inherit" type="button" onclick="this.parentNode.remove()">${ico.sluit()}</button>`;
}

/* --------------------------------------------------------------- DIVERS */

export function statRij(items) {
  return `<div class="stats">${items.map(([k, n]) =>
    `<div class="stat"><div class="n">${esc(String(n))}</div><div class="k">${esc(k)}</div></div>`).join('')}</div>`;
}

export function balken(rijen, opties) {
  opties = opties || {};
  if (!rijen.length) return `<p class="small muted" style="margin:0">${esc(opties.leeg || 'Nog geen gegevens in deze periode')}</p>`;
  const max = Math.max(...rijen.map(r => r.aantal));
  return rijen.slice(0, opties.limiet || 8).map(r => `
    <div class="bar-row">
      <div class="bar-top"><span>${esc(r.label)}</span><span class="n">${r.aantal}×</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.max(5, (r.aantal / max) * 100)}%${r.kleur ? `;background:${r.kleur}` : ''}"></div></div>
    </div>`).join('');
}

export function leegState(titel, tekst) {
  return `<div class="empty"><div class="big">${esc(titel)}</div><p>${esc(tekst)}</p></div>`;
}

export function bevestig(vraag) {
  return window.confirm(vraag);
}

/* Globale haken zodat inline onclick-handlers hierbij kunnen. */
window.__tip = toonTip;
window.__slider = sliderUpdate;
window.__sluitSheet = sluitSheet;
window.__dichtSheet = dichtSheet;
window.__whenQuick = whenQuick;
window.__whenInput = whenInput;
