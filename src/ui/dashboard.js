/**
 * dashboard.js — het analysescherm.
 *
 * Opbouw van boven naar beneden: eerst wat het betekent (inzichten in gewone
 * taal), dan waar je staat (kompas), dan hoe het loopt (verloop), dan de
 * verborgen koppelingen, en pas onderaan de ruwe frequenties.
 *
 * Bij te weinig data toont het scherm eerlijk dat er nog niets te zeggen valt,
 * in plaats van ruis als patroon te presenteren.
 */

import * as A from '../core/analyse.js';
import { store } from '../core/store.js';
import { esc, afgerond } from '../core/util.js';
import { balken, leegState, infoKnop } from './components.js';
import * as G from './charts.js';

export const dashState = { periode: '30' };

const PERIODES = [['7', '7 dagen'], ['30', '30 dagen'], ['alles', 'Alles']];

export function render(herteken) {
  window.__dash = { periode(p) { dashState.periode = p; herteken(); } };

  const alle = store.entries;
  if (!alle.length) {
    return leegState('Nog geen gegevens',
      'Zodra je een paar check-ins en logs hebt, verschijnen hier je patronen en verbanden.');
  }

  const es = A.filterPeriode(alle, dashState.periode);
  const kies = `<div class="segbar" style="margin-bottom:16px">
    ${PERIODES.map(([id, lbl]) =>
      `<button type="button" class="${dashState.periode === id ? 'on' : ''}"
        onclick="window.__dash.periode('${id}')">${lbl}</button>`).join('')}</div>`;

  if (!es.length) {
    return kies + leegState('Niets in deze periode', 'Kies een langere periode om je gegevens te zien.');
  }

  const s = A.samenvatting(es);
  const rijp = A.dataRijpheid(es);

  return kies
    + blokOverzicht(s)
    + blokInzichten(es, rijp)
    + blokKompas(es)
    + blokVerloop(es)
    + blokEmoties(es)
    + blokVerbanden(es, rijp)
    + blokPatronen(es)
    + blokGedrag(es, s)
    + blokRitme(es)
    + blokRuw(es);
}

/* ------------------------------------------------------------- OVERZICHT */

function blokOverzicht(s) {
  return `<div class="hero">
    <div class="stats">
      <div class="stat"><div class="n">${s.totaal}</div><div class="k">invoeren</div></div>
      <div class="stat"><div class="n">${s.dagen}</div><div class="k">actieve dagen</div></div>
      <div class="stat"><div class="n">${s.reeks}</div><div class="k">dagen op rij</div></div>
    </div>
    ${s.positief || s.gezondGekozen ? `<p class="small" style="margin:14px 0 0;color:var(--calm)">
      ${s.positief} positief moment${s.positief === 1 ? '' : 'en'} vastgelegd${s.gezondGekozen ? ` · ${s.gezondGekozen}× de Gezonde Volwassene aan zet` : ''}
    </p>` : ''}
  </div>`;
}

/* ------------------------------------------------------------- INZICHTEN */

function blokInzichten(es, rijp) {
  const lijst = A.inzichten(es);

  if (!lijst.length) {
    const nodig = [];
    if (!rijp.genoegVoorPatronen) nodig.push(`${Math.max(0, 10 - es.length)} invoeren meer voor patronen`);
    if (!rijp.genoegVoorCorrelatie) nodig.push(`${Math.max(0, A.DREMPELS.correlatie - rijp.dagen)} dagen meer voor verbanden met je dagcheck-in`);
    return `<div class="section-title">Wat opvalt</div>
      <div class="card">
        <p class="small muted" style="margin:0 0 8px">
          Nog niet genoeg gegevens om iets betrouwbaars te zeggen. Dat is bewust: bij weinig
          invoeren zou elk "patroon" toeval kunnen zijn.
        </p>
        ${nodig.length ? `<p class="small" style="margin:0;color:var(--text-2)">Nodig: ${esc(nodig.join(' · '))}.</p>` : ''}
      </div>`;
  }

  return `<div class="section-title">Wat opvalt</div>
    ${lijst.map(i => `<div class="insight${['goed', 'ritme'].includes(i.soort) ? ' calm' : ''}">
      <div style="flex:1">
        <div class="txt">${i.tekst}</div>
        <div class="meta">${esc(i.meta)}</div>
      </div>
    </div>`).join('')}
    <p class="small muted" style="margin:2px 0 0">
      Dit zijn samenhangen in jouw gegevens, geen oorzaken — en geen diagnose.
    </p>`;
}

/* ---------------------------------------------------------------- KOMPAS */

function blokKompas(es) {
  const k = A.kompasGemiddelde(es, store.instellingen.kompasDomeinen.length);
  if (!k) return '';
  const domeinen = (k.domeinen && k.domeinen.length) ? k.domeinen : store.instellingen.kompasDomeinen;

  const paren = k.scores.map((s, i) => ({ s, d: domeinen[i] })).filter(p => typeof p.s === 'number');
  const laagste = paren.slice().sort((a, b) => a.s - b.s)[0];
  const hoogste = paren.slice().sort((a, b) => b.s - a.s)[0];

  return `<div class="section-title">Je levenskompas</div>
    <div class="card">
      ${G.radar(k.scores, domeinen, 240)}
      ${laagste && hoogste && laagste.d !== hoogste.d ? `<p class="small muted" style="margin:12px 0 0;text-align:center">
        Sterkst: <span style="color:var(--calm)">${esc(hoogste.d)}</span> (${hoogste.s}) ·
        Meeste ruimte: <span style="color:var(--accent)">${esc(laagste.d)}</span> (${laagste.s})
      </p>` : ''}
    </div>`;
}

/* --------------------------------------------------------------- VERLOOP */

function blokVerloop(es) {
  const kompas = A.kompasDagreeks(es);
  const stemming = A.dagreeks(es, 'context.stemming');
  const energie = A.dagreeks(es, 'context.energie');
  const intens = A.dagreeks(es, 'emotie.intensiteit');

  const kaarten = [];
  if (kompas.length >= 2) kaarten.push(kaart('Levenskompas per dag', G.trend(kompas, { minY: 1, maxY: 10 })));
  if (stemming.length >= 2) kaarten.push(kaart('Stemming per dag', G.trend(stemming, { minY: 0, maxY: 10, kleur: 'var(--calm)' })));
  if (energie.length >= 2) kaarten.push(kaart('Energie per dag', G.trend(energie, { minY: 0, maxY: 10, kleur: 'var(--fam-bedreiging)' })));
  if (intens.length >= 2) kaarten.push(kaart('Intensiteit van momenten', G.trend(intens, { minY: 0, maxY: 10, kleur: 'var(--fam-grens)' })));

  if (!kaarten.length) return '';
  return `<div class="section-title">Verloop</div>${kaarten.join('')}`;
}

function kaart(titel, inhoud, uitleg) {
  return `<div class="card">
    <h3 style="display:flex;align-items:center">${esc(titel)}${uitleg ? infoKnop(titel, uitleg) : ''}</h3>
    <div style="margin-top:10px">${inhoud}</div>
  </div>`;
}

/* -------------------------------------------------------------- EMOTIES */

function blokEmoties(es) {
  const fam = A.emotieFamilies(es);
  if (!fam.totaal) return '';
  const top = A.frequenties(es, 'emotie.primair', 'emotie');
  const lichaam = A.frequenties(es, 'emotie.lichaam', 'lichaam');

  return `<div class="section-title">Gevoelsleven</div>
    ${kaart('Waar je gevoelens vandaan komen', G.familieBand(fam),
      'Emoties gegroepeerd naar waar ze over gaan: bedreiging, grenzen, verlies, zelfbeeld of iets positiefs. De verhouding zegt meer dan een losse emotie.')}
    ${top.length ? kaart('Meest gevoelde emoties', balken(top, { limiet: 6 })) : ''}
    ${lichaam.length ? kaart('Waar je het voelt', balken(lichaam, { limiet: 5 }),
      'Je lichaam meldt een emotie vaak eerder dan je hoofd. Een terugkerende plek is een bruikbaar vroeg signaal.') : ''}`;
}

/* ------------------------------------------------------------ VERBANDEN */

function blokVerbanden(es, rijp) {
  if (!rijp.genoegVoorPatronen) return '';

  const triggerModus = A.samenval(es, 'situatie.trigger', 'trigger', 'schemawerk.modus', 'modus');
  const schemaModus = A.samenval(es, 'schemawerk.schema', 'schema', 'schemawerk.modus', 'modus');
  const emotieLichaam = A.samenval(es, 'emotie.primair', 'emotie', 'emotie.lichaam', 'lichaam');
  const modusGedrag = A.samenval(es, 'schemawerk.modus', 'modus', 'gedrag.functie', 'actieFunctie');

  const blokken = [];
  if (triggerModus.length) blokken.push(kaart('Aanleiding → modus', G.verbandenLijst(triggerModus),
    'Welke aanleiding je in welke stand duwt. Hoe eerder je dat ziet aankomen, hoe meer keuze je hebt.'));
  if (schemaModus.length) blokken.push(kaart('Schema → modus', G.verbandenLijst(schemaModus),
    'Welk levensthema welke copingstijl oproept. Dit is de kern van schematherapie.'));
  if (emotieLichaam.length) blokken.push(kaart('Emotie → lichaam', G.verbandenLijst(emotieLichaam),
    'Het lichamelijke adres van je emoties.'));
  if (modusGedrag.length) blokken.push(kaart('Modus → functie van je gedrag', G.verbandenLijst(modusGedrag),
    'Vanuit welke stand je vooral ongemak wegduwt, en vanuit welke je iets opbouwt.'));

  if (!blokken.length) return '';
  return `<div class="section-title">Verborgen koppelingen</div>
    ${blokken.join('')}
    <p class="small muted" style="margin:2px 0 0">
      "×&nbsp;vaker dan gemiddeld" vergelijkt met hoe vaak het rechterdeel überhaupt voorkomt.
      Alleen paren die minstens ${A.DREMPELS.samenval}× voorkwamen worden getoond.
    </p>`;
}

/* ------------------------------------------------------------- PATRONEN */

function blokPatronen(es) {
  const schemas = A.frequenties(es, 'schemawerk.schema', 'schema');
  const modi = A.frequenties(es, 'schemawerk.modus', 'modus');
  const domeinen = A.schemaDomeinen(es);
  const balansData = A.modusBalans(es);
  const behoeften = A.frequenties(es, 'schemawerk.kernbehoefte', 'kernbehoefte');

  if (!schemas.length && !modi.length) return '';

  return `<div class="section-title">Schema's en modi</div>
    ${balansData.totaal ? kaart('Balans tussen je modi', G.modusBalansBalk(balansData),
      'Kindmodi zijn rauwe gevoelens, copingmodi je bescherming, oudermodi overgenomen stemmen. Het aandeel "Gezond" is wat je wilt zien groeien.') : ''}
    ${domeinen.length ? kaart('Zwaartepunt in je schemadomeinen', balken(domeinen),
      'De achttien schema’s vallen in vijf domeinen. Waar het zwaartepunt ligt zegt meer dan één los schema.') : ''}
    ${schemas.length ? kaart('Meest geraakte schema\u2019s', balken(schemas, { limiet: 6 })) : ''}
    ${modi.length ? kaart('Meest voorkomende modi', balken(modi, { limiet: 6 })) : ''}
    ${behoeften.length ? kaart('Kernbehoeften onder druk', balken(behoeften)) : ''}`;
}

/* --------------------------------------------------------------- GEDRAG */

function blokGedrag(es, s) {
  const functies = A.frequenties(es, 'gedrag.functie', 'actieFunctie');
  const gv = A.gedachteVerschuiving(es);
  const zc = A.dagreeks(es, 'act.zelfcompassie');
  const blokken = [];

  if (s.kort + s.lang > 0) {
    blokken.push(kaart('Korte tegenover lange termijn',
      G.balans('Korte termijn', s.kort, 'Lange termijn', s.lang, { zin: 'van je keuzes bouwde aan iets duurzaams' })));
  }
  if (functies.length) {
    blokken.push(kaart('Waar je gedrag voor diende', balken(functies),
      'Wegduwen, controleren en aanpassen dempen ongemak. Opbouwen kost meer en levert meer op. De verhouding is belangrijker dan één keuze.'));
  }
  if (gv) {
    blokken.push(kaart('Werkt het uitpluizen van gedachten?', G.voorNa(gv),
      'De geloofwaardigheid van je oorspronkelijke gedachte, voor en na het uitwerken. Zakt die structureel, dan werkt de methode voor jou.'));
  }
  if (zc.length >= 3) {
    blokken.push(kaart('Zelfcompassie per dag', G.trend(zc, { minY: 0, maxY: 10, kleur: 'var(--calm)' }),
      'Hoe mild je jezelf behandelt op moeilijke momenten. Dit is de directe tegenhanger van de Straffende Ouder.'));
  }

  if (!blokken.length) return '';
  return `<div class="section-title">Keuzes en omgang</div>${blokken.join('')}`;
}

/* ---------------------------------------------------------------- RITME */

function blokRitme(es) {
  const r = A.dagritme(es);
  if (r.totaal < 4) return '';
  return `<div class="section-title">Dagritme</div>
    ${kaart('Wanneer je logt', G.heatmap(r),
      'Donkerder is vaker. Terugkerende blokken laten zien wanneer het zwaar wordt — vaak rond overgangen: ochtendspits, einde werkdag, avond.')}`;
}

/* ------------------------------------------------------------------ RUW */

function blokRuw(es) {
  const triggers = A.frequenties(es, 'situatie.trigger', 'trigger');
  const denkfouten = A.frequenties(es, 'cognitie.denkfouten', 'denkfout');
  const positief = A.frequenties(es, 'positief.type', 'positiefType');
  const blokken = [];
  if (triggers.length) blokken.push(kaart('Aanleidingen', balken(triggers, { limiet: 8 })));
  if (denkfouten.length) blokken.push(kaart('Denkfouten', balken(denkfouten, { limiet: 8 }),
    'Welke denkvertekeningen bij jou het vaakst langskomen. Herkennen is genoeg — bestrijden hoeft niet.'));
  if (positief.length) blokken.push(kaart('Soorten goede momenten', balken(positief)));
  if (!blokken.length) return '';
  return `<div class="section-title">Frequenties</div>${blokken.join('')}`;
}
