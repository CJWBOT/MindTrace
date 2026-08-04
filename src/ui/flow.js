/**
 * flow.js — de dagelijkse check-in.
 *
 * Bewust kort: drie stappen, samen ruim binnen twee minuten. Een check-in die
 * te veel vraagt wordt overgeslagen, en een overgeslagen check-in levert geen
 * data. De zware analyse zit in de QLogs, niet hier.
 */

import { CONTEXT_METINGEN, POSITIEF_TYPES, KOMPAS_UITLEG } from '../data/catalog.js';
import { store, voegToe } from '../core/store.js';
import { esc } from '../core/util.js';
import { slider, chip, infoKnop, wanneerVeld, toast } from './components.js';
import { radar } from './charts.js';
import * as nav from '../core/nav.js';

const STAPPEN = [
  { titel: 'Hoe is je dag?',      lede: 'Vier korte schuifjes. Dit is je achtergrond — geen enkele gebeurtenis in het bijzonder.' },
  { titel: 'Je levenskompas',     lede: KOMPAS_UITLEG },
  { titel: 'Eén goed moment',     lede: 'Iets wat prettig was, lukte, of waarin je een oud patroon doorbrak. Ook een klein ding telt.' },
];

export const flowState = {
  actief: false,
  stap: 1,
  klaar: false,
  wanneer: null,
  context: { slaap: 5, energie: 5, spanning: 5, stemming: 5 },
  kompas: null,
  positief: { type: null, tekst: '' },
};

/** Heeft vandaag al een check-in? Voorkomt dubbele dagmetingen. */
export function checkinVandaag() {
  const vandaag = new Date().toLocaleDateString('sv-SE');
  return store.entries.some(e =>
    e.kind === 'checkin' && new Date(e.occurredAt).toLocaleDateString('sv-SE') === vandaag);
}

/** Kompas hoeft niet dagelijks — eens per week is genoeg en houdt het betekenisvol. */
export function kompasRecentGemeten() {
  const grens = Date.now() - 6 * 86400000;
  return store.entries.some(e => e.kompas && new Date(e.occurredAt).getTime() >= grens);
}

export function startFlow(herteken) {
  // Terugknop: een stap terug, en vanaf stap 1 de check-in verlaten.
  if (!nav.heeft('flow')) {
    nav.duw('flow', () => {
      if (!flowState.actief) return true;
      if (flowState.klaar) { stopFlow(); if (herteken) herteken(); return true; }
      const lijst = stappenLijst();
      const i = lijst.indexOf(flowState.stap);
      if (i > 0) { flowState.stap = lijst[i - 1]; if (herteken) herteken(); return false; }
      stopFlow();
      if (herteken) herteken();
      return true;
    });
  }
  flowState.actief = true;
  flowState.stap = 1;
  flowState.klaar = false;
  flowState.wanneer = new Date().toISOString();
  flowState.context = { slaap: 5, energie: 5, spanning: 5, stemming: 5 };
  flowState.kompas = kompasRecentGemeten() ? null : store.instellingen.kompasDomeinen.map(() => 5);
  flowState.positief = { type: null, tekst: '' };
}

export function stopFlow() {
  flowState.actief = false;
  flowState.klaar = false;
}

/** Stap 2 wordt overgeslagen als het kompas deze week al gemeten is. */
function stappenLijst() {
  return flowState.kompas === null ? [1, 3] : [1, 2, 3];
}

export function render(herteken) {
  window.__flow = maakActies(herteken);

  if (flowState.klaar) return renderKlaar();

  const lijst = stappenLijst();
  const idx = lijst.indexOf(flowState.stap);
  const s = STAPPEN[flowState.stap - 1];

  return `
    <div class="steps">${lijst.map((n, i) =>
      `<i class="${i <= idx ? 'on' : ''}"></i>`).join('')}</div>
    <div class="step-head">
      <div>
        <div class="kicker">Check-in · stap ${idx + 1} van ${lijst.length}</div>
        <h2>${esc(s.titel)}</h2>
        <p class="lede">${esc(s.lede)}</p>
      </div>
      <button class="iconbtn" type="button" aria-label="Stoppen" onclick="window.__flow.stop()">✕</button>
    </div>
    <div class="step-body">${renderStap()}</div>`;
}

function renderStap() {
  if (flowState.stap === 1) return renderContext();
  if (flowState.stap === 2) return renderKompas();
  return renderPositief();
}

function renderContext() {
  return `
    ${CONTEXT_METINGEN.map(m =>
      slider(m, flowState.context[m.id], `window.__flow.ctx('${m.id}', this.value)`)).join('')}
    ${wanneerVeld(flowState.wanneer, iso => { flowState.wanneer = iso; })}
    <div class="wizard-foot">
      <button class="btn btn-primary" type="button" onclick="window.__flow.volgende()">Volgende</button>
    </div>`;
}

function renderKompas() {
  const domeinen = store.instellingen.kompasDomeinen;
  return `
    <div class="card" style="padding:14px">
      <div id="flow-radar">${radar(flowState.kompas, domeinen, 210)}</div>
    </div>
    ${domeinen.map((d, i) => slider(
      { id: 'k' + i, label: d, laag: 'ver van deze waarde', hoog: 'volledig in lijn',
        uitleg: `Hoe goed paste je gedrag de afgelopen tijd bij wat je belangrijk vindt op het gebied ${d}?` },
      flowState.kompas[i],
      `window.__flow.kompas(${i}, this.value)`)).join('')}
    <div class="wizard-foot">
      <button class="btn btn-ghost" type="button" onclick="window.__flow.vorige()">Terug</button>
      <button class="btn btn-primary" type="button" onclick="window.__flow.volgende()">Volgende</button>
    </div>`;
}

function renderPositief() {
  return `
    <div class="chips col" style="margin-bottom:16px">
      ${POSITIEF_TYPES.map(p =>
        chip(p, flowState.positief.type === p.id, `window.__flow.pos('${p.id}')`, { calm: true })).join('')}
    </div>
    <div class="field">
      <label>Wat was het?<span class="hint">optioneel</span></label>
      <textarea rows="3" maxlength="2000" placeholder="Eén zin is genoeg…"
        oninput="window.__flow.posTekst(this.value)">${esc(flowState.positief.tekst)}</textarea>
    </div>
    <div class="wizard-foot">
      <button class="btn btn-ghost" type="button" onclick="window.__flow.vorige()">Terug</button>
      <button class="btn btn-primary" type="button" onclick="window.__flow.afronden()">Check-in afronden</button>
    </div>
    <button class="linkbtn" style="display:block;margin:14px auto 0" type="button"
      onclick="window.__flow.afronden()">Overslaan en afronden</button>`;
}

function renderKlaar() {
  return `
    <div class="empty" style="padding-top:56px">
      <div style="width:64px;height:64px;border-radius:50%;background:var(--calm-soft);border:2px solid var(--calm);
        display:flex;align-items:center;justify-content:center;margin:0 auto 20px;color:var(--calm)">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
          stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l5 5L20 6"/></svg>
      </div>
      <div class="big">Check-in genoteerd</div>
      <p>Je dagbeeld is bijgewerkt. Kom gerust terug met een QLog als er vandaag iets gebeurt.</p>
      <div style="max-width:280px;margin:22px auto 0">
        <button class="btn btn-quiet" type="button" onclick="window.__flow.stop()">Terug naar vandaag</button>
      </div>
    </div>`;
}

function maakActies(herteken) {
  return {
    ctx(veld, waarde) { flowState.context[veld] = Number(waarde); },

    kompas(i, waarde) {
      flowState.kompas[i] = Number(waarde);
      const el = document.getElementById('flow-radar');
      if (el) el.innerHTML = radar(flowState.kompas, store.instellingen.kompasDomeinen, 210);
    },

    pos(id) {
      flowState.positief.type = flowState.positief.type === id ? null : id;
      herteken();
    },

    posTekst(v) { flowState.positief.tekst = v; },

    volgende() {
      const lijst = stappenLijst();
      const i = lijst.indexOf(flowState.stap);
      if (i < lijst.length - 1) {
        flowState.stap = lijst[i + 1];
        herteken();
        const sc = document.querySelector('.screen');
        if (sc) sc.scrollTop = 0;
      } else {
        this.afronden();
      }
    },

    vorige() {
      const lijst = stappenLijst();
      const i = lijst.indexOf(flowState.stap);
      if (i > 0) { flowState.stap = lijst[i - 1]; herteken(); }
    },

    afronden() {
      const entry = voegToe({
        kind: 'checkin',
        occurredAt: flowState.wanneer,
        context: flowState.context,
        kompas: flowState.kompas
          ? { domeinen: store.instellingen.kompasDomeinen, scores: flowState.kompas }
          : null,
        positief: (flowState.positief.type || flowState.positief.tekst)
          ? { type: flowState.positief.type, tekst: flowState.positief.tekst }
          : null,
      });
      if (!entry) { toast('Er was niets in te vullen', 'err'); return; }
      flowState.klaar = true;
      herteken();
      if (window.__naSync) window.__naSync();
    },

    stop() { if (nav.heeft('flow')) nav.terug(); else { stopFlow(); herteken(); } },
  };
}
