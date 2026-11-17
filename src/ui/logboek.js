/**
 * logboek.js — chronologisch overzicht van alle invoeren.
 * Gegroepeerd per dag van de gebeurtenis, uitklapbaar voor de details.
 */

import { store, verwijder } from '../core/store.js';
import { esc, kort, tijdStr, dagLabel } from '../core/util.js';
import { label as catLabel, EMOTIES } from '../data/catalog.js';
import { ENTRY_KINDS } from '../core/model.js';
import { leegState, ico, bevestig, toast } from './components.js';
import { radar } from './charts.js';

export const logState = { open: null };

const FAM_KLEUR = {
  bedreiging: 'var(--fam-bedreiging)', grens: 'var(--fam-grens)', verlies: 'var(--fam-verlies)',
  zelfbeeld: 'var(--fam-zelfbeeld)', positief: 'var(--fam-positief)',
};
const EMO_FAM = new Map(EMOTIES.map(e => [e.id, e.familie]));

export function render(herteken) {
  window.__log = {
    klap(id) { logState.open = logState.open === id ? null : id; herteken(); },
    wis(id) {
      if (!bevestig('Deze invoer verwijderen? Dit kan niet ongedaan worden gemaakt.\n\nEen al gesynchroniseerde rij blijft in je Google Sheet staan.')) return;
      verwijder(id);
      logState.open = null;
      toast('Verwijderd');
      herteken();
    },
  };

  if (!store.entries.length) {
    return leegState('Nog geen invoeren', 'Begin met een dagcheck-in of een QLog vanaf het tabblad Vandaag.');
  }

  const gesorteerd = store.entries.slice().sort((a, b) => a.occurredAt < b.occurredAt ? 1 : -1);
  const perDag = new Map();
  for (const e of gesorteerd) {
    const d = new Date(e.occurredAt).toLocaleDateString('sv-SE');
    if (!perDag.has(d)) perDag.set(d, []);
    perDag.get(d).push(e);
  }

  return [...perDag.entries()].map(([datum, lijst]) => `
    <div class="daylabel">${esc(dagLabel(datum))}</div>
    ${lijst.map(kaart).join('')}
  `).join('');
}

function kaart(e) {
  const open = logState.open === e.id;
  const soort = ENTRY_KINDS[e.kind] ? ENTRY_KINDS[e.kind].label : e.kind;
  const fam = e.emotie && e.emotie.primair ? EMO_FAM.get(e.emotie.primair) : null;
  const kleur = e.positief ? 'var(--calm)' : (fam ? FAM_KLEUR[fam] : 'var(--text-3)');

  return `<div style="margin-bottom:8px">
    <button class="entry" type="button" onclick="window.__log.klap('${esc(e.id)}')" style="margin-bottom:0">
      <span class="time">${esc(tijdStr(e.occurredAt))}</span>
      <span class="dot" style="background:${kleur}"></span>
      <span class="body">
        <span class="kind">${esc(soort)}</span>
        <span class="prev">${esc(voorbeeld(e))}</span>
      </span>
      <span style="color:var(--text-3);transform:rotate(${open ? 180 : 0}deg);transition:transform .2s">${ico.chevron()}</span>
    </button>
    ${open ? `<div class="detail" style="background:var(--surface);border:1px solid var(--line);border-top:0;border-radius:0 0 10px 10px;margin-top:-2px">
      ${details(e)}
      <button class="linkbtn" type="button" style="color:var(--danger);margin-top:8px"
        onclick="window.__log.wis('${esc(e.id)}')">Verwijderen</button>
    </div>` : ''}
  </div>`;
}

function voorbeeld(e) {
  if (e.situatie && e.situatie.tekst) return kort(e.situatie.tekst, 110);
  if (e.positief && e.positief.tekst) return kort(e.positief.tekst, 110);
  if (e.cognitie && e.cognitie.gedachte) return kort(e.cognitie.gedachte, 110);
  if (e.emotie && e.emotie.primair) return catLabel('emotie', e.emotie.primair);
  if (e.positief && e.positief.type) return catLabel('positiefType', e.positief.type);
  if (e.schemawerk && e.schemawerk.schema) return catLabel('schema', e.schemawerk.schema);
  if (e.schemawerk && e.schemawerk.modus) return catLabel('modus', e.schemawerk.modus);
  if (e.situatie && e.situatie.trigger) return catLabel('trigger', e.situatie.trigger);
  if (e.gedrag && e.gedrag.tekst) return kort(e.gedrag.tekst, 110);
  if (e.context) return 'Dagcheck-in';
  if (e.kompas) return 'Levenskompas bijgewerkt';
  return '—';
}

function rij(k, v) {
  return v ? `<div class="row"><span class="k">${esc(k)}:</span><span class="v">${esc(v)}</span></div>` : '';
}

function details(e) {
  let h = '';
  if (e.context) {
    h += rij('Slaap', num(e.context.slaap)) + rij('Energie', num(e.context.energie))
      + rij('Spanning', num(e.context.spanning)) + rij('Stemming', num(e.context.stemming));
  }
  if (e.situatie) {
    h += rij('Situatie', e.situatie.tekst);
    h += rij('Aanleiding', e.situatie.trigger ? catLabel('trigger', e.situatie.trigger) : '');
  }
  if (e.emotie) {
    h += rij('Emotie', e.emotie.primair ? catLabel('emotie', e.emotie.primair) : '');
    if (e.emotie.secundair && e.emotie.secundair.length) {
      h += rij('Ook', e.emotie.secundair.map(i => catLabel('emotie', i)).join(', '));
    }
    h += rij('Intensiteit', num(e.emotie.intensiteit));
    if (e.emotie.lichaam && e.emotie.lichaam.length) {
      h += rij('In je lijf', e.emotie.lichaam.map(i => catLabel('lichaam', i)).join(', '));
    }
  }
  if (e.cognitie) {
    h += rij('Gedachte', e.cognitie.gedachte);
    h += rij('Geloofwaardig', e.cognitie.geloofwaardigheid !== null ? e.cognitie.geloofwaardigheid + '%' : '');
    if (e.cognitie.denkfouten && e.cognitie.denkfouten.length) {
      h += rij('Denkfouten', e.cognitie.denkfouten.map(i => catLabel('denkfout', i)).join(', '));
    }
    h += rij('Alternatief', e.cognitie.alternatief);
    h += rij('Daarna geloofwaardig', e.cognitie.geloofwaardigheidNa !== null ? e.cognitie.geloofwaardigheidNa + '%' : '');
  }
  if (e.schemawerk) {
    h += rij('Schema', e.schemawerk.schema ? catLabel('schema', e.schemawerk.schema) : '');
    h += rij('Modus', e.schemawerk.modus ? catLabel('modus', e.schemawerk.modus) : '');
    h += rij('Kernbehoefte', e.schemawerk.kernbehoefte ? catLabel('kernbehoefte', e.schemawerk.kernbehoefte) : '');
  }
  if (e.act) {
    h += rij('Verstrengeling', num(e.act.fusie)) + rij('Ruimte voor gevoel', num(e.act.vermijding))
      + rij('Aanwezig', num(e.act.aanwezigheid)) + rij('Zelfcompassie', num(e.act.zelfcompassie));
  }
  if (e.gedrag) {
    h += rij('Actie', e.gedrag.tekst);
    h += rij('Diende voor', e.gedrag.functie ? catLabel('actieFunctie', e.gedrag.functie) : '');
    h += rij('Termijn', e.gedrag.termijn === 'kort' ? 'Korte termijn' : e.gedrag.termijn === 'lang' ? 'Lange termijn' : '');
  }
  if (e.positief) {
    h += rij('Soort', e.positief.type ? catLabel('positiefType', e.positief.type) : '');
    h += rij('Wat', e.positief.tekst);
  }
  if (e.notitie) h += rij('Notitie', e.notitie);

  if (e.kompas && e.kompas.scores.some(s => typeof s === 'number')) {
    h += `<div style="margin-top:10px">${radar(e.kompas.scores, e.kompas.domeinen, 190)}</div>`;
  }

  const ingevoerd = new Date(e.createdAt).getTime() - new Date(e.occurredAt).getTime();
  if (ingevoerd > 3600000) {
    h += `<p class="small muted" style="margin:10px 0 0">Achteraf ingevoerd op ${esc(new Date(e.createdAt).toLocaleString('nl-NL'))}</p>`;
  }

  return h || '<p class="small muted" style="margin:0">Geen details</p>';
}

function num(v) { return (v === null || v === undefined) ? '' : String(v) + '/10'; }
