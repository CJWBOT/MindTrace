/**
 * model.js — datamodel v2 van MindTrace.
 *
 * Twee vormen van dezelfde waarheid:
 *
 *   1. INTERN (genest)  — waar de app en het dashboard mee werken. Secties zijn
 *      optioneel, zodat een korte QLog geen lege velden hoeft te dragen.
 *   2. PLAT (rij)       — wat naar Google Sheets en CSV gaat. Vaste kolomvolgorde;
 *      nieuwe kolommen komen er altijd achteraan bij, zodat bestaande sheets
 *      en formules nooit verschuiven.
 *
 * Twee tijdstippen, bewust gescheiden:
 *   occurredAt  wanneer het gebeurde  → hierop wordt gesorteerd en geanalyseerd
 *   createdAt   wanneer je het invoerde → alleen voor jezelf terug te zien
 */

import { bestaat, idsVan } from '../data/catalog.js';

export const SCHEMA_VERSION = 2;

/** De soorten invoer. 'checkin' is de dagelijkse Flow, de rest zijn QLogs. */
export const ENTRY_KINDS = {
  checkin:  { label: 'Dagcheck-in',     secties: ['context', 'kompas', 'positief'] },
  moment:   { label: 'Moeilijk moment', secties: ['situatie', 'emotie', 'cognitie', 'schemawerk', 'act', 'gedrag'] },
  emotie:   { label: 'Emotie',          secties: ['situatie', 'emotie'] },
  gedachte: { label: 'Gedachte',        secties: ['cognitie'] },
  patroon:  { label: 'Schema of modus', secties: ['schemawerk'] },
  keuze:    { label: 'Actie of keuze',  secties: ['gedrag', 'act'] },
  positief: { label: 'Positief moment', secties: ['positief', 'emotie'] },
  kompas:   { label: 'Levenskompas',    secties: ['kompas'] },
};

export const MAX_TEKST = 2000;
export const MAX_KOMPAS_DOMEINEN = 6;

/* ------------------------------------------------------------------ */
/* HULPFUNCTIES — alles wat binnenkomt gaat hier doorheen              */
/* ------------------------------------------------------------------ */

export function nieuwId() {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  } catch (e) { /* val terug */ }
  return 'k_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
}

/** Tekst: type afdwingen, controletekens weg, lengte begrenzen. */
export function schoonTekst(v, max) {
  if (v === undefined || v === null) return '';
  let s = String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  s = s.trim();
  const limiet = max || MAX_TEKST;
  return s.length > limiet ? s.slice(0, limiet) : s;
}

/** Getal binnen bereik, of null. Nooit NaN, nooit een string. */
export function schoonGetal(v, min, max) {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  if (!isFinite(n)) return null;
  return Math.min(max, Math.max(min, n));
}

/** Score op de vaste 0–10 schaal, afgerond op hele stappen. */
export function schoonScore(v) {
  const n = schoonGetal(v, 0, 10);
  return n === null ? null : Math.round(n);
}

/** Eén catalogus-id, of null als hij niet bestaat. */
function schoonId(soort, v) {
  if (!v) return null;
  const s = String(v);
  return bestaat(soort, s) ? s : null;
}

/** Lijst catalogus-id's: onbekende weg, duplicaten weg, aantal begrensd. */
function schoonIdLijst(soort, v, max) {
  if (!Array.isArray(v)) return [];
  const gezien = new Set();
  const uit = [];
  for (const item of v) {
    const id = schoonId(soort, item);
    if (id && !gezien.has(id)) { gezien.add(id); uit.push(id); }
    if (uit.length >= (max || 10)) break;
  }
  return uit;
}

/** ISO-tijdstempel, of null als hij onbruikbaar is. */
export function schoonTijd(v) {
  if (!v) return null;
  const d = new Date(v);
  if (isNaN(d.getTime())) return null;
  // Bescherming tegen kapotte klokken en typfouten in de datumpicker.
  const jaar = d.getUTCFullYear();
  if (jaar < 2000 || jaar > 2100) return null;
  return d.toISOString();
}

/** Lokale datum- en tijddelen, voor groeperen per dag zonder tijdzone-verrassingen. */
export function lokaleDelen(iso) {
  const d = new Date(iso);
  const p = n => String(n).padStart(2, '0');
  return {
    datum: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
    tijd: `${p(d.getHours())}:${p(d.getMinutes())}`,
    weekdag: d.getDay(),          // 0 = zondag
    uur: d.getHours(),
  };
}

/* ------------------------------------------------------------------ */
/* SECTIES                                                             */
/* ------------------------------------------------------------------ */

function schoonContext(c) {
  if (!c || typeof c !== 'object') return null;
  const uit = {
    slaap:    schoonScore(c.slaap),
    energie:  schoonScore(c.energie),
    spanning: schoonScore(c.spanning),
    stemming: schoonScore(c.stemming),
  };
  return Object.values(uit).some(v => v !== null) ? uit : null;
}

function schoonSituatie(s) {
  if (!s || typeof s !== 'object') return null;
  const uit = {
    tekst:   schoonTekst(s.tekst),
    trigger: schoonId('trigger', s.trigger),
  };
  return (uit.tekst || uit.trigger) ? uit : null;
}

function schoonEmotie(e) {
  if (!e || typeof e !== 'object') return null;
  const uit = {
    primair:      schoonId('emotie', e.primair),
    secundair:    schoonIdLijst('emotie', e.secundair, 4),
    intensiteit:  schoonScore(e.intensiteit),
    lichaam:      schoonIdLijst('lichaam', e.lichaam, 4),
  };
  const leeg = !uit.primair && !uit.secundair.length && uit.intensiteit === null && !uit.lichaam.length;
  return leeg ? null : uit;
}

function schoonCognitie(c) {
  if (!c || typeof c !== 'object') return null;
  const uit = {
    gedachte:           schoonTekst(c.gedachte),
    geloofwaardigheid:  schoonGetal(c.geloofwaardigheid, 0, 100),
    denkfouten:         schoonIdLijst('denkfout', c.denkfouten, 5),
    alternatief:        schoonTekst(c.alternatief),
    geloofwaardigheidNa: schoonGetal(c.geloofwaardigheidNa, 0, 100),
  };
  const leeg = !uit.gedachte && !uit.alternatief && !uit.denkfouten.length
    && uit.geloofwaardigheid === null && uit.geloofwaardigheidNa === null;
  return leeg ? null : uit;
}

function schoonSchemawerk(s) {
  if (!s || typeof s !== 'object') return null;
  const uit = {
    schema:       schoonId('schema', s.schema),
    modus:        schoonId('modus', s.modus),
    kernbehoefte: schoonId('kernbehoefte', s.kernbehoefte),
  };
  return Object.values(uit).some(v => v !== null) ? uit : null;
}

function schoonAct(a) {
  if (!a || typeof a !== 'object') return null;
  const uit = {
    fusie:         schoonScore(a.fusie),
    vermijding:    schoonScore(a.vermijding),
    aanwezigheid:  schoonScore(a.aanwezigheid),
    zelfcompassie: schoonScore(a.zelfcompassie),
  };
  return Object.values(uit).some(v => v !== null) ? uit : null;
}

function schoonGedrag(g) {
  if (!g || typeof g !== 'object') return null;
  const uit = {
    tekst:      schoonTekst(g.tekst),
    functie:    schoonId('actieFunctie', g.functie),
    termijn:    (g.termijn === 'kort' || g.termijn === 'lang') ? g.termijn : null,
    plezier:    schoonScore(g.plezier),
    voldoening: schoonScore(g.voldoening),
  };
  const leeg = !uit.tekst && !uit.functie && !uit.termijn
    && uit.plezier === null && uit.voldoening === null;
  return leeg ? null : uit;
}

function schoonPositief(p) {
  if (!p || typeof p !== 'object') return null;
  const uit = {
    tekst: schoonTekst(p.tekst),
    type:  schoonId('positiefType', p.type),
  };
  return (uit.tekst || uit.type) ? uit : null;
}

function schoonKompas(k) {
  if (!k || typeof k !== 'object') return null;
  const domeinen = Array.isArray(k.domeinen) ? k.domeinen.slice(0, MAX_KOMPAS_DOMEINEN).map(d => schoonTekst(d, 60)) : [];
  const scores = Array.isArray(k.scores) ? k.scores.slice(0, MAX_KOMPAS_DOMEINEN).map(schoonScore) : [];
  if (!scores.some(s => s !== null)) return null;
  return { domeinen, scores };
}

/* ------------------------------------------------------------------ */
/* ENTRY BOUWEN EN VALIDEREN                                           */
/* ------------------------------------------------------------------ */

/**
 * Maakt een gevalideerde entry. Alles wat niet klopt wordt stil weggelaten in
 * plaats van de invoer te laten mislukken — een half ingevulde log is altijd
 * beter dan een verloren log.
 */
export function maakEntry(ruw) {
  const kind = ENTRY_KINDS[ruw && ruw.kind] ? ruw.kind : 'moment';
  const nu = new Date().toISOString();
  const createdAt = schoonTijd(ruw.createdAt) || nu;
  // Zonder expliciet gebeurtenismoment nemen we het invoermoment aan.
  const occurredAt = schoonTijd(ruw.occurredAt) || createdAt;

  const entry = {
    schemaVersion: SCHEMA_VERSION,
    id: (typeof ruw.id === 'string' && ruw.id.length && ruw.id.length <= 128) ? ruw.id : nieuwId(),
    kind,
    occurredAt,
    createdAt,
    context:    schoonContext(ruw.context),
    situatie:   schoonSituatie(ruw.situatie),
    emotie:     schoonEmotie(ruw.emotie),
    cognitie:   schoonCognitie(ruw.cognitie),
    schemawerk: schoonSchemawerk(ruw.schemawerk),
    act:        schoonAct(ruw.act),
    gedrag:     schoonGedrag(ruw.gedrag),
    positief:   schoonPositief(ruw.positief),
    kompas:     schoonKompas(ruw.kompas),
    notitie:    schoonTekst(ruw.notitie),
  };
  return entry;
}

/** Heeft deze entry überhaupt inhoud? Voorkomt lege rijen in je Sheet. */
export function heeftInhoud(entry) {
  const secties = ['context', 'situatie', 'emotie', 'cognitie', 'schemawerk', 'act', 'gedrag', 'positief', 'kompas'];
  return secties.some(s => entry[s] !== null) || !!entry.notitie;
}

/* ------------------------------------------------------------------ */
/* PLATTE PROJECTIE — naar Sheets en CSV                               */
/* ------------------------------------------------------------------ */

/**
 * Vaste kolomvolgorde. Nieuwe velden ALTIJD onderaan toevoegen, nooit
 * ertussen — bestaande sheets, grafieken en formules blijven dan kloppen.
 */
export const KOLOMMEN = [
  'id', 'kind', 'gebeurtenis_datum', 'gebeurtenis_tijd', 'gebeurtenis_iso',
  'ingevoerd_iso', 'weekdag', 'uur',
  'context_slaap', 'context_energie', 'context_spanning', 'context_stemming',
  'situatie_tekst', 'situatie_trigger',
  'emotie_primair', 'emotie_secundair', 'emotie_intensiteit', 'emotie_lichaam',
  'gedachte', 'gedachte_geloofwaardigheid', 'denkfouten', 'gedachte_alternatief', 'gedachte_geloofwaardigheid_na',
  'schema', 'modus', 'kernbehoefte',
  'act_fusie', 'act_vermijding', 'act_aanwezigheid', 'act_zelfcompassie',
  'gedrag_tekst', 'gedrag_functie', 'gedrag_termijn', 'gedrag_plezier', 'gedrag_voldoening',
  'positief_type', 'positief_tekst',
  'kompas1_label', 'kompas1_score', 'kompas2_label', 'kompas2_score', 'kompas3_label', 'kompas3_score',
  'kompas4_label', 'kompas4_score', 'kompas5_label', 'kompas5_score', 'kompas6_label', 'kompas6_score',
  'notitie', 'schema_versie',
];

const leeg = v => (v === null || v === undefined ? '' : v);

/** Zet een geneste entry om naar één platte rij (object op kolomnaam). */
export function naarPlat(entry) {
  const rij = {};
  KOLOMMEN.forEach(k => { rij[k] = ''; });

  const d = lokaleDelen(entry.occurredAt);
  rij.id = entry.id;
  rij.kind = entry.kind;
  rij.gebeurtenis_datum = d.datum;
  rij.gebeurtenis_tijd = d.tijd;
  rij.gebeurtenis_iso = entry.occurredAt;
  rij.ingevoerd_iso = entry.createdAt;
  rij.weekdag = d.weekdag;
  rij.uur = d.uur;
  rij.schema_versie = entry.schemaVersion;

  if (entry.context) {
    rij.context_slaap = leeg(entry.context.slaap);
    rij.context_energie = leeg(entry.context.energie);
    rij.context_spanning = leeg(entry.context.spanning);
    rij.context_stemming = leeg(entry.context.stemming);
  }
  if (entry.situatie) {
    rij.situatie_tekst = entry.situatie.tekst;
    rij.situatie_trigger = leeg(entry.situatie.trigger);
  }
  if (entry.emotie) {
    rij.emotie_primair = leeg(entry.emotie.primair);
    rij.emotie_secundair = entry.emotie.secundair.join('|');
    rij.emotie_intensiteit = leeg(entry.emotie.intensiteit);
    rij.emotie_lichaam = entry.emotie.lichaam.join('|');
  }
  if (entry.cognitie) {
    rij.gedachte = entry.cognitie.gedachte;
    rij.gedachte_geloofwaardigheid = leeg(entry.cognitie.geloofwaardigheid);
    rij.denkfouten = entry.cognitie.denkfouten.join('|');
    rij.gedachte_alternatief = entry.cognitie.alternatief;
    rij.gedachte_geloofwaardigheid_na = leeg(entry.cognitie.geloofwaardigheidNa);
  }
  if (entry.schemawerk) {
    rij.schema = leeg(entry.schemawerk.schema);
    rij.modus = leeg(entry.schemawerk.modus);
    rij.kernbehoefte = leeg(entry.schemawerk.kernbehoefte);
  }
  if (entry.act) {
    rij.act_fusie = leeg(entry.act.fusie);
    rij.act_vermijding = leeg(entry.act.vermijding);
    rij.act_aanwezigheid = leeg(entry.act.aanwezigheid);
    rij.act_zelfcompassie = leeg(entry.act.zelfcompassie);
  }
  if (entry.gedrag) {
    rij.gedrag_tekst = entry.gedrag.tekst;
    rij.gedrag_functie = leeg(entry.gedrag.functie);
    rij.gedrag_termijn = leeg(entry.gedrag.termijn);
    rij.gedrag_plezier = leeg(entry.gedrag.plezier);
    rij.gedrag_voldoening = leeg(entry.gedrag.voldoening);
  }
  if (entry.positief) {
    rij.positief_type = leeg(entry.positief.type);
    rij.positief_tekst = entry.positief.tekst;
  }
  if (entry.kompas) {
    for (let i = 0; i < MAX_KOMPAS_DOMEINEN; i++) {
      rij['kompas' + (i + 1) + '_label'] = leeg(entry.kompas.domeinen[i]);
      rij['kompas' + (i + 1) + '_score'] = leeg(entry.kompas.scores[i]);
    }
  }
  rij.notitie = entry.notitie;
  return rij;
}

/* ------------------------------------------------------------------ */
/* SORTEREN — altijd op gebeurtenismoment                              */
/* ------------------------------------------------------------------ */

/** Chronologisch op wanneer het gebeurde; invoermoment breekt de gelijkstand. */
export function chronologisch(a, b) {
  if (a.occurredAt !== b.occurredAt) return a.occurredAt < b.occurredAt ? -1 : 1;
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
  return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
}

export function sorteerChronologisch(entries) {
  return entries.slice().sort(chronologisch);
}

/* ------------------------------------------------------------------ */
/* MIGRATIE v1 → v2                                                    */
/* ------------------------------------------------------------------ */

// De v1-app bewaarde labels; v2 bewaart id's. Deze tabellen vertalen terug.
const V1_TRIGGER = {
  'Afwijzing of kritiek': 'afwijzing', 'Fout gemaakt of gefaald': 'falen',
  'Verlies van controle': 'controle', 'Overprikkeld, te veel': 'overprikkeling',
  'Buitengesloten of eenzaam': 'buitengesloten', 'Onrecht of oneerlijkheid': 'onrecht',
  'Verplichting of verantwoordelijkheid': 'verplichting', 'Anders / onduidelijk': 'anders',
};
const V1_SCHEMA = {
  'Verlating & Instabiliteit': 'verlating', 'Wantrouwen & Misbruik': 'wantrouwen',
  'Emotionele Verwaarlozing': 'verwaarlozing', 'Tekortschieten & Schaamte': 'tekortschieten',
  'Sociaal Isolement': 'isolement', 'Falen': 'falen_schema',
  'Kwetsbaarheid voor Onheil': 'kwetsbaarheid', 'Onderwerping': 'onderwerping',
  'Zelfopoffering': 'zelfopoffering', 'Goedkeuring Zoeken': 'goedkeuring',
  'Hoge Eisen & Perfectionisme': 'hoge_eisen', 'Onvoldoende Zelfcontrole': 'zelfcontrole',
};
const V1_MODUS = {
  'Kwetsbaar Kind': 'kwetsbaar_kind', 'Boos Kind': 'boos_kind', 'Impulsief Kind': 'impulsief_kind',
  'Vrolijk Kind': 'vrolijk_kind', 'Onderworpen Overgever': 'onderworpen_overgever',
  'Afstandelijke Beschermer': 'afstandelijke_beschermer',
  'Overcompenseerder / Aanvaller': 'overcompenseerder', 'Straffende Ouder': 'straffende_ouder',
  'Eisende Ouder': 'eisende_ouder', 'Gezonde Volwassene': 'gezonde_volwassene',
};
const V1_BEHOEFTE = {
  'Gehechtheid & Veiligheid': 'gehechtheid', 'Autonomie & Competentie': 'autonomie',
  'Vrijheid om Emoties te Uiten': 'expressie', 'Spontaniteit & Spel': 'spontaniteit',
  'Realistische Grenzen': 'grenzen',
};
const V1_KIND = {
  volledige_flow: 'moment', quick_situatie: 'emotie', quick_schema_modus: 'patroon',
  quick_actie: 'keuze', quick_levenskompas: 'kompas',
};

/** Zet één oude platte v1-rij om naar een v2-entry. */
export function migreerV1Entry(oud) {
  if (!oud || typeof oud !== 'object') return null;
  if (oud.type_invoer === 'verbindingstest') return null; // testrijen niet meenemen

  const tijdstip = schoonTijd(oud.tijdstip) || new Date().toISOString();
  const kompasDomeinen = [], kompasScores = [];
  for (let i = 1; i <= 6; i++) {
    const l = oud['lk' + i + '_label'], s = oud['lk' + i + '_score'];
    if (l || (s !== '' && s !== undefined && s !== null)) {
      kompasDomeinen.push(l || '');
      kompasScores.push(s);
    }
  }

  return maakEntry({
    id: oud.id,
    kind: V1_KIND[oud.type_invoer] || 'moment',
    occurredAt: tijdstip,   // v1 kende geen apart gebeurtenismoment
    createdAt: tijdstip,
    situatie: { tekst: oud.situatie_tekst, trigger: V1_TRIGGER[oud.trigger_label] },
    emotie: { intensiteit: oud.intensiteit_score },
    schemawerk: {
      schema: V1_SCHEMA[oud.schema_label],
      modus: V1_MODUS[oud.modus_label],
      kernbehoefte: V1_BEHOEFTE[oud.kernbehoefte_label],
    },
    gedrag: {
      tekst: oud.actie_tekst,
      termijn: oud.actie_keuze === 'korte_termijn' ? 'kort'
             : oud.actie_keuze === 'lange_termijn' ? 'lang' : null,
    },
    kompas: kompasScores.length ? { domeinen: kompasDomeinen, scores: kompasScores } : null,
  });
}

/**
 * Migreert een hele opgeslagen dataset. Herkent zowel v1 (platte rijen met
 * type_invoer) als v2, zodat een oude back-up gewoon ingelezen kan worden.
 */
export function migreerDataset(ruweLijst) {
  if (!Array.isArray(ruweLijst)) return { entries: [], gemigreerd: 0, overgeslagen: 0 };
  const entries = [];
  let gemigreerd = 0, overgeslagen = 0;

  for (const item of ruweLijst) {
    if (!item || typeof item !== 'object') { overgeslagen++; continue; }
    let entry = null;
    if (item.schemaVersion === SCHEMA_VERSION || item.kind) {
      entry = maakEntry(item);
    } else if (item.type_invoer !== undefined) {
      entry = migreerV1Entry(item);
      if (entry) gemigreerd++;
    }
    if (entry && heeftInhoud(entry)) entries.push(entry);
    else overgeslagen++;
  }
  return { entries: sorteerChronologisch(entries), gemigreerd, overgeslagen };
}

/** Voegt entries samen zonder duplicaten (op id). Voor herstel uit back-up. */
export function voegSamen(bestaand, nieuw) {
  const opId = new Map(bestaand.map(e => [e.id, e]));
  let toegevoegd = 0;
  for (const e of nieuw) {
    if (!opId.has(e.id)) { opId.set(e.id, e); toegevoegd++; }
  }
  return { entries: sorteerChronologisch([...opId.values()]), toegevoegd };
}

export const CATALOGUS_IDS = { idsVan };
