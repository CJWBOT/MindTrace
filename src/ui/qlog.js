/**
 * qlog.js — de situatiegebonden logs.
 *
 * Zeven ingangen, zodat er voor elke gemoedstoestand iets passends is:
 *   moment    het volledige verhaal (situatie → emotie → gedachte → patroon → actie)
 *   emotie    snel een gevoel vastleggen
 *   gedachte  één gedachte uitpluizen volgens CGT
 *   patroon   schema of modus herkennen
 *   keuze     wat deed je, en waar diende het voor
 *   positief  savoring en corrigerende ervaringen
 *   kompas    tussentijdse waardencheck
 *
 * Elke log opent als onderblad, heeft een datum- en tijdkiezer voor het moment
 * zelf, en toont uitleg bij elke term.
 */

import {
  TRIGGERS, EMOTIES, LICHAAM, DENKFOUTEN, SCHEMAS, MODI, KERNBEHOEFTEN,
  ACT_METINGEN, ACTIE_FUNCTIES, POSITIEF_TYPES, SCHEMA_DOMEINEN, MODUS_CATS,
  TRIGGER_SUGGESTIES, KOMPAS_UITLEG,
} from '../data/catalog.js';
import { store, voegToe } from '../core/store.js';
import { esc, debounce } from '../core/util.js';
import { chip, slider, infoKnop, wanneerVeld, openSheet, verversSheet, sluitSheet, dichtSheet, zetSheetTerug, toast } from './components.js';
import { radar } from './charts.js';

export const QLOGS = [
  { id: 'moment',   titel: 'Moeilijk moment', sub: 'Het hele verhaal, stap voor stap', kleur: 'var(--fam-grens)',
    uitleg: 'Voor een moment dat je wilt begrijpen: wat gebeurde er, wat voelde je, wat dacht je, welk patroon werd wakker en wat deed je.' },
  { id: 'emotie',   titel: 'Emotie', sub: 'Snel een gevoel vastleggen', kleur: 'var(--fam-verlies)',
    uitleg: 'Alleen benoemen wat je voelt en hoe sterk. Preciezer benoemen helpt je het beter te reguleren.' },
  { id: 'gedachte', titel: 'Gedachte uitpluizen', sub: 'Volgens de CGT-methode', kleur: 'var(--fam-zelfbeeld)',
    uitleg: 'Neem één gedachte, kijk hoe geloofwaardig hij is, zoek de denkfout en formuleer een eerlijker alternatief.' },
  { id: 'patroon',  titel: 'Schema of modus', sub: 'Welk oud patroon werd wakker', kleur: 'var(--fam-bedreiging)',
    uitleg: 'Herken welk levensthema geraakt werd en in welke stand je schoot.' },
  { id: 'keuze',    titel: 'Actie of keuze', sub: 'Wat deed je, en waarvoor', kleur: 'var(--accent)',
    uitleg: 'Leg vast wat je deed en waar het voor diende: ongemak dempen, of iets opbouwen dat ertoe doet.' },
  { id: 'positief', titel: 'Positief moment', sub: 'Wat goed ging of lukte', kleur: 'var(--calm)',
    uitleg: 'Ook opbouwende momenten registreren. Alleen problemen bijhouden traint je aandacht op problemen.' },
  { id: 'kompas',   titel: 'Levenskompas', sub: 'Tussentijdse waardencheck', kleur: 'var(--calm)',
    uitleg: KOMPAS_UITLEG },
];

let d = null;          // het werkconcept
let opGereed = null;   // wordt geroepen na opslaan
let sessieId = 0;      // beschermt tegen een sluitfunctie van een vorige sessie die de verse data van een nieuwe overschrijft

function leegConcept(soort) {
  return {
    soort,
    stap: 1,
    wanneer: new Date().toISOString(),
    situatie: { tekst: '', trigger: null },
    emotie: { primair: null, secundair: [], intensiteit: 5, lichaam: [] },
    cognitie: { gedachte: '', geloofwaardigheid: 70, denkfouten: [], alternatief: '', geloofwaardigheidNa: null },
    schemawerk: { schema: null, modus: null, kernbehoefte: null },
    act: { fusie: 5, vermijding: 5, aanwezigheid: 5, zelfcompassie: 5 },
    gedrag: { tekst: '', functie: null, termijn: null, plezier: null, voldoening: null },
    positief: { type: null, tekst: '' },
    kompas: store.instellingen.kompasDomeinen.map(() => 5),
    alles: { schemas: false, modi: false, emoties: false },
  };
}

/** Bij een volledig moment lopen we door meerdere stappen. */
const MOMENT_STAPPEN = [
  { sleutel: 'situatie', titel: 'Wat gebeurde er?' },
  { sleutel: 'emotie',   titel: 'Wat voelde je?' },
  { sleutel: 'gedachte', titel: 'Wat dacht je?' },
  { sleutel: 'patroon',  titel: 'Welk patroon werd wakker?' },
  { sleutel: 'act',      titel: 'Hoe stond je erin?' },
  { sleutel: 'gedrag',   titel: 'Wat deed je?' },
];

export function open(soort, gereed) {
  const mijnSessie = ++sessieId;
  d = leegConcept(soort);
  opGereed = gereed;
  const def = QLOGS.find(q => q.id === soort);
  window.__q = acties();
  // Als er ondertussen alweer een nieuwere sessie gestart is, is dit een
  // vertraagde sluitfunctie van een vorig blad — dan mag hij de inmiddels
  // verse data niet meer wegvegen.
  openSheet(def ? def.titel : 'Log', body(), () => { if (mijnSessie === sessieId) d = null; });
  // Terugknop van Android: eerst een stap terug in de wizard, dan pas sluiten.
  zetSheetTerug(() => {
    if (d && d.soort === 'moment' && d.stap > 1) { d.stap--; hertekenBlad(); return false; }
    return true;
  });
}

function hertekenBlad() { verversSheet(body()); }

/* ------------------------------------------------------------------ BODY */

function body() {
  if (!d) return '';
  if (d.soort === 'moment') return bodyMoment();
  if (d.soort === 'emotie') return bodyEmotie() + wanneerEnOpslaan();
  if (d.soort === 'gedachte') return bodyGedachte() + wanneerEnOpslaan();
  if (d.soort === 'patroon') return bodyPatroon() + wanneerEnOpslaan();
  if (d.soort === 'keuze') return bodyGedrag() + wanneerEnOpslaan();
  if (d.soort === 'positief') return bodyPositief() + wanneerEnOpslaan();
  if (d.soort === 'kompas') return bodyKompas() + wanneerEnOpslaan();
  return '';
}

function wanneerEnOpslaan(knopTekst) {
  return `${wanneerVeld(d.wanneer, iso => { d.wanneer = iso; })}
    <button class="btn btn-primary" type="button" style="margin-bottom:8px"
      onclick="window.__q.bewaar()">${esc(knopTekst || 'Opslaan')}</button>`;
}

function bodyMoment() {
  const stap = MOMENT_STAPPEN[d.stap - 1];
  const inhoud = {
    situatie: bodySituatie, emotie: bodyEmotie, gedachte: bodyGedachte,
    patroon: bodyPatroon, act: bodyAct, gedrag: bodyGedrag,
  }[stap.sleutel]();

  const laatste = d.stap === MOMENT_STAPPEN.length;
  return `
    <div class="steps">${MOMENT_STAPPEN.map((_, i) =>
      `<i class="${i < d.stap ? 'on' : ''}"></i>`).join('')}</div>
    <div style="margin-bottom:14px">
      <div class="kicker" style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--accent);font-weight:650">
        Stap ${d.stap} van ${MOMENT_STAPPEN.length}</div>
      <h2 style="margin:2px 0 0;font-size:19px;font-weight:650">${esc(stap.titel)}</h2>
    </div>
    ${inhoud}
    ${d.stap === 1 ? wanneerVeld(d.wanneer, iso => { d.wanneer = iso; }) : ''}
    <div class="wizard-foot">
      ${d.stap > 1 ? `<button class="btn btn-ghost" type="button" onclick="window.__q.terug()">Terug</button>` : ''}
      <button class="btn btn-primary" type="button" onclick="window.__q.${laatste ? 'bewaar()' : 'verder()'}">
        ${laatste ? 'Opslaan' : 'Volgende'}</button>
    </div>
    ${!laatste ? `<button class="linkbtn" style="display:block;margin:12px auto 4px" type="button"
      onclick="window.__q.bewaar()">Nu al opslaan</button>` : ''}`;
}

/* --------------------------------------------------------------- SECTIES */

function bodySituatie() {
  return `
    <div class="field">
      <label>Wat gebeurde er?<span class="hint">optioneel</span></label>
      <textarea id="ta_situatie_tekst" rows="3" maxlength="2000" placeholder="Kort in je eigen woorden…"
        oninput="window.__q.setTekst('situatie.tekst', this.value)">${esc(d.situatie.tekst)}</textarea>
    </div>
    <div class="field">
      <label>Wat was de aanleiding?${infoKnop('Aanleiding', 'De gebeurtenis of het signaal dat het gevoel op gang bracht. Weet je het niet zeker? Kies "Anders" — ook dat is bruikbare informatie.')}</label>
      <div class="chips two">
        ${TRIGGERS.map(t => chip(t, d.situatie.trigger === t.id, `window.__q.kies('situatie.trigger','${t.id}')`)).join('')}
      </div>
    </div>`;
}

function bodyEmotie() {
  const sug = suggesties('emoties');
  const lijst = (d.alles.emoties || !sug.length) ? EMOTIES : EMOTIES.filter(e => sug.includes(e.id));
  return `
    <div class="field">
      <label style="justify-content:space-between">
        <span style="display:flex;align-items:center">Welke emotie?${infoKnop('Emotie benoemen', 'Hoe preciezer je een gevoel benoemt, hoe beter je het kunt hanteren. Schaamte en schuld voelen bijvoorbeeld hetzelfde, maar vragen om iets heel anders.')}</span>
        ${sug.length ? `<button class="linkbtn" type="button" onclick="window.__q.toonAlles('emoties')">
          ${d.alles.emoties ? 'Toon suggesties' : 'Alle ' + EMOTIES.length}</button>` : ''}
      </label>
      <div class="chips two">
        ${lijst.map(e => chip(e, d.emotie.primair === e.id, `window.__q.kies('emotie.primair','${e.id}')`)).join('')}
      </div>
    </div>
    ${slider({ id: 'intens', label: 'Hoe sterk?', laag: 'nauwelijks', hoog: 'overweldigend',
      uitleg: 'De kracht van het gevoel op dat moment, niet hoe erg de situatie objectief was.' },
      d.emotie.intensiteit, `window.__q.set('emotie.intensiteit', this.value)`)}
    <div class="field">
      <label>Waar voelde je het?${infoKnop('Lichamelijke sensatie', 'Emoties hebben een adres in je lijf. Dat leren herkennen geeft je een vroeg signaal, nog voor je gedachten op gang komen.')}<span class="hint">meerdere mogelijk</span></label>
      <div class="chips two">
        ${LICHAAM.map(l => chip(l, d.emotie.lichaam.includes(l.id), `window.__q.wissel('emotie.lichaam','${l.id}')`)).join('')}
      </div>
    </div>`;
}

function bodyGedachte() {
  return `
    <div class="field">
      <label>Welke gedachte schoot door je hoofd?${infoKnop('Automatische gedachte', 'De zin die er vanzelf was, in jouw eigen woorden. Niet wat je achteraf redelijk vindt, maar wat er op dat moment door je heen ging.')}</label>
      <textarea id="ta_cognitie_gedachte" rows="2" maxlength="2000" placeholder="Bijvoorbeeld: ik verpest het altijd…"
        oninput="window.__q.setTekst('cognitie.gedachte', this.value)">${esc(d.cognitie.gedachte)}</textarea>
    </div>
    ${slider({ id: 'gel', label: 'Hoe geloofwaardig voelde die?', laag: 'onzin', hoog: 'absoluut waar',
      uitleg: 'Hoeveel procent geloofde je die gedachte op dat moment? Later kun je kijken of dat percentage zakt.' },
      d.cognitie.geloofwaardigheid, `window.__q.set('cognitie.geloofwaardigheid', this.value)`,
      { min: 0, max: 100, step: 5, eenheid: '%' })}
    <div class="field">
      <label>Herken je een denkfout?${infoKnop('Denkfouten', 'Vaste patronen waarin ons denken vertekent onder stress. Ze herkennen maakt de gedachte kleiner — je hoeft hem niet te bestrijden, alleen te zien voor wat hij is.')}<span class="hint">optioneel</span></label>
      <div class="chips col">
        ${DENKFOUTEN.map(f => chip(f, d.cognitie.denkfouten.includes(f.id), `window.__q.wissel('cognitie.denkfouten','${f.id}')`)).join('')}
      </div>
    </div>
    <div class="field">
      <label>Wat is een eerlijker manier om het te zien?${infoKnop('Alternatieve gedachte', 'Niet positief denken, maar accuraat denken. Wat zou je tegen een goede vriend zeggen die dit vertelde?')}<span class="hint">optioneel</span></label>
      <textarea id="ta_cognitie_alternatief" rows="2" maxlength="2000" placeholder="Iets wat wél klopt en waar je iets aan hebt…"
        oninput="window.__q.setTekst('cognitie.alternatief', this.value)">${esc(d.cognitie.alternatief)}</textarea>
    </div>
    ${d.cognitie.alternatief ? slider(
      { id: 'gelna', label: 'En hoe geloofwaardig is de eerste gedachte nu?', laag: 'onzin', hoog: 'absoluut waar',
        uitleg: 'Meestal zakt dit percentage nadat je de gedachte hebt uitgeplozen. Dat verschil is precies wat je in het dashboard terugziet.' },
      d.cognitie.geloofwaardigheidNa === null ? d.cognitie.geloofwaardigheid : d.cognitie.geloofwaardigheidNa,
      `window.__q.set('cognitie.geloofwaardigheidNa', this.value)`,
      { min: 0, max: 100, step: 5, eenheid: '%' }) : ''}`;
}

function bodyPatroon() {
  const sugS = suggesties('schemas'), sugM = suggesties('modi');
  const schemas = (d.alles.schemas || !sugS.length) ? SCHEMAS : SCHEMAS.filter(s => sugS.includes(s.id));
  const modi = (d.alles.modi || !sugM.length) ? MODI : MODI.filter(m => sugM.includes(m.id));

  return `
    <div class="field">
      <label style="justify-content:space-between">
        <span style="display:flex;align-items:center">Welk schema werd geraakt?${infoKnop('Schema', 'Een diepgeworteld thema uit je levensgeschiedenis dat kleurt hoe je situaties beleeft. Het is geen diagnose — het is een bril die soms opgezet wordt.')}</span>
        ${sugS.length ? `<button class="linkbtn" type="button" onclick="window.__q.toonAlles('schemas')">
          ${d.alles.schemas ? 'Toon suggesties' : 'Alle ' + SCHEMAS.length}</button>` : ''}
      </label>
      <div class="chips col">
        ${schemas.map(s => chip(s, d.schemawerk.schema === s.id, `window.__q.kies('schemawerk.schema','${s.id}')`,
          { sub: SCHEMA_DOMEINEN[s.domein] ? SCHEMA_DOMEINEN[s.domein].label : '' })).join('')}
      </div>
    </div>
    <div class="field">
      <label style="justify-content:space-between">
        <span style="display:flex;align-items:center">In welke modus schoot je?${infoKnop('Modus', 'De stand waarin je op dat moment stond. Iedereen wisselt tussen modi — het gaat erom dat je merkt wanneer een oude stand het overneemt.')}</span>
        ${sugM.length ? `<button class="linkbtn" type="button" onclick="window.__q.toonAlles('modi')">
          ${d.alles.modi ? 'Toon suggesties' : 'Alle ' + MODI.length}</button>` : ''}
      </label>
      <div class="chips col">
        ${modi.map(m => chip(m, d.schemawerk.modus === m.id, `window.__q.kies('schemawerk.modus','${m.id}')`,
          { sub: MODUS_CATS[m.cat] ? MODUS_CATS[m.cat].label : '' })).join('')}
      </div>
    </div>
    <div class="field">
      <label>Welke kernbehoefte stond onder druk?${infoKnop('Kernbehoefte', 'De vijf basisbehoeften waar schema’s uit voortkomen. Zien wat je écht miste, maakt duidelijker wat je nu nodig hebt.')}<span class="hint">optioneel</span></label>
      <div class="chips col">
        ${KERNBEHOEFTEN.map(k => chip(k, d.schemawerk.kernbehoefte === k.id, `window.__q.kies('schemawerk.kernbehoefte','${k.id}')`)).join('')}
      </div>
    </div>`;
}

function bodyAct() {
  return `<p class="small muted" style="margin:-4px 0 16px">
      Vier vragen over hoe je met het gevoel omging. Niet over of je het goed deed.
    </p>
    ${ACT_METINGEN.map(m => slider(m, d.act[m.id], `window.__q.set('act.${m.id}', this.value)`)).join('')}`;
}

function bodyGedrag() {
  return `
    <div class="field">
      <label>Wat deed je?<span class="hint">optioneel</span></label>
      <textarea id="ta_gedrag_tekst" rows="2" maxlength="2000" placeholder="Bijvoorbeeld: weggelopen, gesprek aangegaan…"
        oninput="window.__q.setTekst('gedrag.tekst', this.value)">${esc(d.gedrag.tekst)}</textarea>
    </div>
    <div class="field">
      <label>Waar diende dat vooral voor?${infoKnop('Functie van je gedrag', 'Niet óf het goed of fout was, maar waar het voor diende. Ongemak wegduwen werkt direct en houdt het patroon in stand; iets opbouwen kost nu meer en levert later meer op.')}</label>
      <div class="chips col">
        ${ACTIE_FUNCTIES.map(f => chip(f, d.gedrag.functie === f.id, `window.__q.kies('gedrag.functie','${f.id}')`,
          { calm: f.id === 'opbouwen' })).join('')}
      </div>
    </div>
    <div class="field">
      <label>En op welke termijn hielp het?</label>
      <div class="chips two">
        ${chip({ label: 'Korte termijn', uitleg: 'Het gaf nu verlichting, maar loste niets structureels op.' },
          d.gedrag.termijn === 'kort', `window.__q.kies('gedrag.termijn','kort')`)}
        ${chip({ label: 'Lange termijn', uitleg: 'Het kostte nu moeite, maar bouwt aan iets duurzaams.' },
          d.gedrag.termijn === 'lang', `window.__q.kies('gedrag.termijn','lang')`, { calm: true })}
      </div>
    </div>`;
}

function bodyPositief() {
  return `
    <div class="field">
      <label>Wat voor moment was dit?${infoKnop('Positief registreren', 'Bij stress vernauwt je aandacht naar wat misgaat. Goede momenten expliciet vastleggen werkt dat tegen — en laat zien dat er wél iets groeit.')}</label>
      <div class="chips col">
        ${POSITIEF_TYPES.map(p => chip(p, d.positief.type === p.id, `window.__q.kies('positief.type','${p.id}')`, { calm: true })).join('')}
      </div>
    </div>
    <div class="field">
      <label>Wat gebeurde er?<span class="hint">optioneel</span></label>
      <textarea id="ta_positief_tekst" rows="3" maxlength="2000" placeholder="Beschrijf het even, dan blijft het beter hangen…"
        oninput="window.__q.setTekst('positief.tekst', this.value)">${esc(d.positief.tekst)}</textarea>
    </div>
    <div class="field">
      <label>Welke emotie hoorde erbij?<span class="hint">optioneel</span></label>
      <div class="chips two">
        ${EMOTIES.filter(e => e.familie === 'positief').map(e =>
          chip(e, d.emotie.primair === e.id, `window.__q.kies('emotie.primair','${e.id}')`)).join('')}
      </div>
    </div>`;
}

function bodyKompas() {
  const domeinen = store.instellingen.kompasDomeinen;
  return `<p class="small muted" style="margin:-4px 0 14px">${esc(KOMPAS_UITLEG)}</p>
    <div class="card" style="padding:12px"><div id="q-radar">${radar(d.kompas, domeinen, 200)}</div></div>
    ${domeinen.map((dom, i) => slider(
      { id: 'qk' + i, label: dom, laag: 'ver van deze waarde', hoog: 'volledig in lijn',
        uitleg: `Hoe goed paste je gedrag de afgelopen tijd bij wat je belangrijk vindt op het gebied ${dom}?` },
      d.kompas[i], `window.__q.kompas(${i}, this.value)`)).join('')}`;
}

/* ----------------------------------------------------------- SUGGESTIES */

function suggesties(soort) {
  const t = d.situatie.trigger;
  if (!t || !TRIGGER_SUGGESTIES[t]) return [];
  return TRIGGER_SUGGESTIES[t][soort] || [];
}

/* --------------------------------------------------------------- ACTIES */

function zetPad(obj, padStr, waarde) {
  const delen = padStr.split('.');
  let cur = obj;
  for (let i = 0; i < delen.length - 1; i++) cur = cur[delen[i]];
  cur[delen[delen.length - 1]] = waarde;
}
function leesPad(obj, padStr) {
  let cur = obj;
  for (const deel of padStr.split('.')) { if (cur == null) return undefined; cur = cur[deel]; }
  return cur;
}

function acties() {
  // Herteken pas kort nadat je stopt met typen: direct bij elke toetsaanslag
  // zou de cursor uit het veld halen. verversSheet() herstelt daarna focus
  // en cursorpositie zelf, dus typen loopt gewoon door na de reveal.
  const herzienNaTypen = debounce(() => hertekenBlad(), 350);

  return {
    set(padStr, waarde) {
      const num = Number(waarde);
      zetPad(d, padStr, (waarde !== '' && !isNaN(num) && typeof waarde !== 'boolean' && /^[\d.]+$/.test(String(waarde))) ? num : waarde);
    },

    /**
     * Voor tekstvelden (textarea's). Werkt de data meteen bij — opslaan of
     * doorklikken werkt dus altijd met de actuele tekst — en plant daarna
     * een herteken, voor het geval iets elders in het scherm van dit veld
     * afhangt (zoals het "geloofwaardigheid ná"-schuifje).
     */
    setTekst(padStr, waarde) {
      zetPad(d, padStr, waarde);
      herzienNaTypen();
    },

    kies(padStr, id) {
      const huidig = leesPad(d, padStr);
      zetPad(d, padStr, huidig === id ? null : id);
      hertekenBlad();
    },

    wissel(padStr, id) {
      const lijst = leesPad(d, padStr) || [];
      const i = lijst.indexOf(id);
      if (i === -1) lijst.push(id); else lijst.splice(i, 1);
      hertekenBlad();
    },

    toonAlles(soort) { d.alles[soort] = !d.alles[soort]; hertekenBlad(); },

    kompas(i, waarde) {
      d.kompas[i] = Number(waarde);
      const el = document.getElementById('q-radar');
      if (el) el.innerHTML = radar(d.kompas, store.instellingen.kompasDomeinen, 200);
    },

    verder() {
      if (d.stap < MOMENT_STAPPEN.length) {
        d.stap++;
        hertekenBlad();
        const s = document.querySelector('.sheet');
        if (s) s.scrollTop = 0;
      }
    },

    terug() { if (d.stap > 1) { d.stap--; hertekenBlad(); } },

    bewaar() {
      const entry = voegToe(naarEntry());
      if (!entry) { toast('Vul eerst iets in', 'err'); return; }
      // Terugknop-afhandeling uitzetten: opslaan moet het blad sluiten,
      // niet een stap terug zetten in de wizard.
      zetSheetTerug(null);
      dichtSheet();
      toast('Opgeslagen', 'ok');
      if (opGereed) opGereed();
      if (window.__naSync) window.__naSync();
    },
  };
}

/** Zet het werkconcept om naar de vorm die het datamodel verwacht. */
function naarEntry() {
  const soort = d.soort;
  const basis = { kind: soort === 'moment' ? 'moment' : soort, occurredAt: d.wanneer };

  const neemSituatie = ['moment', 'emotie'].includes(soort);
  const neemEmotie = ['moment', 'emotie', 'positief'].includes(soort);
  const neemCognitie = ['moment', 'gedachte'].includes(soort);
  const neemPatroon = ['moment', 'patroon'].includes(soort);
  const neemAct = ['moment', 'keuze'].includes(soort);
  const neemGedrag = ['moment', 'keuze'].includes(soort);
  const neemPositief = soort === 'positief';
  const neemKompas = soort === 'kompas';

  return Object.assign(basis, {
    situatie: neemSituatie ? d.situatie : null,
    emotie: neemEmotie ? d.emotie : null,
    cognitie: neemCognitie ? d.cognitie : null,
    schemawerk: neemPatroon ? d.schemawerk : null,
    act: neemAct ? d.act : null,
    gedrag: neemGedrag ? d.gedrag : null,
    positief: neemPositief ? d.positief : null,
    kompas: neemKompas ? { domeinen: store.instellingen.kompasDomeinen, scores: d.kompas } : null,
  });
}
