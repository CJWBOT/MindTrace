/**
 * analyse.js — rekenwerk voor het dashboard.
 *
 * Belangrijkste regel: liever niets zeggen dan iets suggereren.
 * Een tracker die bij drie invoeren al "patronen" meldt, leert je verbanden
 * zien die er niet zijn. Daarom staan overal ondergrenzen op, wordt het
 * aantal waarnemingen altijd meegegeven, en is de formulering associatief
 * ("hangt samen met") en nooit oorzakelijk.
 */

import { pad, gemiddelde, afgerond, kortDatum } from './util.js';
import { label as catLabel, EMOTIES, SCHEMA_DOMEINEN, SCHEMAS, MODI } from '../data/catalog.js';

/** Ondergrenzen waaronder we geen uitspraak doen. */
export const DREMPELS = {
  samenval: 4,      // minimaal aantal keer dat A voorkomt
  samenvalLift: 1.6,// hoe veel vaker dan gemiddeld voordat het opvalt
  correlatie: 8,    // minimaal aantal dagen met beide metingen
  correlatieR: 0.4, // minimale sterkte
  trend: 3,         // minimaal aantal dagen voor een lijn
};

/* --------------------------------------------------------------- FILTEREN */

export function filterPeriode(entries, dagen) {
  if (!dagen || dagen === 'alles') return entries.slice();
  const grens = new Date();
  grens.setDate(grens.getDate() - (Number(dagen) - 1));
  grens.setHours(0, 0, 0, 0);
  return entries.filter(e => new Date(e.occurredAt) >= grens);
}

export function lokaleDatum(entry) {
  const d = new Date(entry.occurredAt);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* ------------------------------------------------------------ FREQUENTIES */

/**
 * Telt hoe vaak elke waarde op een pad voorkomt.
 * @returns [{ id, label, aantal, deel }] gesorteerd van hoog naar laag
 */
export function frequenties(entries, veldPad, soort) {
  const telling = new Map();
  let totaal = 0;
  for (const e of entries) {
    const v = pad(e, veldPad);
    const waarden = Array.isArray(v) ? v : (v ? [v] : []);
    for (const w of waarden) {
      telling.set(w, (telling.get(w) || 0) + 1);
      totaal++;
    }
  }
  return [...telling.entries()]
    .map(([id, aantal]) => ({ id, label: soort ? catLabel(soort, id) : id, aantal, deel: totaal ? aantal / totaal : 0 }))
    .sort((a, b) => b.aantal - a.aantal);
}

/* ----------------------------------------------------------------- TRENDS */

/**
 * Dagreeks van een numeriek veld: per dag het gemiddelde.
 * @returns [{ datum, label, waarde, n }]
 */
export function dagreeks(entries, veldPad) {
  const perDag = new Map();
  for (const e of entries) {
    const v = pad(e, veldPad);
    if (typeof v !== 'number') continue;
    const d = lokaleDatum(e);
    if (!perDag.has(d)) perDag.set(d, []);
    perDag.get(d).push(v);
  }
  return [...perDag.entries()]
    .sort((a, b) => a[0] < b[0] ? -1 : 1)
    .map(([datum, lijst]) => ({
      datum, label: kortDatum(datum),
      waarde: afgerond(gemiddelde(lijst), 1), n: lijst.length,
    }));
}

/** Gemiddeld levenskompas over alle invoeren met kompasdata. */
export function kompasGemiddelde(entries, aantalDomeinen) {
  const n = aantalDomeinen || 6;
  const sommen = new Array(n).fill(0);
  const tellers = new Array(n).fill(0);
  let domeinen = null;
  for (const e of entries) {
    if (!e.kompas || !Array.isArray(e.kompas.scores)) continue;
    if (!domeinen && e.kompas.domeinen && e.kompas.domeinen.length) domeinen = e.kompas.domeinen;
    e.kompas.scores.forEach((s, i) => {
      if (typeof s === 'number' && i < n) { sommen[i] += s; tellers[i]++; }
    });
  }
  if (!tellers.some(t => t > 0)) return null;
  return {
    domeinen: domeinen || [],
    scores: sommen.map((s, i) => tellers[i] ? afgerond(s / tellers[i], 1) : null),
    n: Math.max(...tellers),
  };
}

/** Dagreeks van het kompasgemiddelde over alle domeinen samen. */
export function kompasDagreeks(entries) {
  const perDag = new Map();
  for (const e of entries) {
    if (!e.kompas || !Array.isArray(e.kompas.scores)) continue;
    const g = gemiddelde(e.kompas.scores.filter(s => typeof s === 'number'));
    if (g === null) continue;
    const d = lokaleDatum(e);
    if (!perDag.has(d)) perDag.set(d, []);
    perDag.get(d).push(g);
  }
  return [...perDag.entries()]
    .sort((a, b) => a[0] < b[0] ? -1 : 1)
    .map(([datum, lijst]) => ({ datum, label: kortDatum(datum), waarde: afgerond(gemiddelde(lijst), 1), n: lijst.length }));
}

/* ------------------------------------------------------------- DAGRITME */

/**
 * Wanneer op de dag en op welke weekdag speelt er iets?
 * @returns { raster: number[7][6], max, totaal } — 6 blokken van 4 uur
 */
export function dagritme(entries) {
  const raster = Array.from({ length: 7 }, () => new Array(6).fill(0));
  let max = 0, totaal = 0;
  for (const e of entries) {
    const d = new Date(e.occurredAt);
    const wd = d.getDay();
    const blok = Math.floor(d.getHours() / 4);
    raster[wd][blok]++;
    totaal++;
    if (raster[wd][blok] > max) max = raster[wd][blok];
  }
  return { raster, max, totaal };
}

export const RITME_BLOKKEN = ['0-4', '4-8', '8-12', '12-16', '16-20', '20-24'];
export const RITME_DAGEN = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];

/* -------------------------------------------------------- SAMENVAL (LIFT) */

/**
 * Zoekt paren die vaker samen voorkomen dan je op basis van toeval verwacht.
 * lift = P(B | A) / P(B). Boven 1 betekent: vaker samen dan gemiddeld.
 *
 * @returns [{ a, b, aLabel, bLabel, samen, aTotaal, kans, lift }]
 */
export function samenval(entries, padA, soortA, padB, soortB) {
  const aTelling = new Map();
  const bTelling = new Map();
  const paren = new Map();
  let n = 0;

  for (const e of entries) {
    const av = pad(e, padA);
    const bv = pad(e, padB);
    const as = Array.isArray(av) ? av : (av ? [av] : []);
    const bs = Array.isArray(bv) ? bv : (bv ? [bv] : []);
    if (!as.length && !bs.length) continue;
    n++;
    as.forEach(a => aTelling.set(a, (aTelling.get(a) || 0) + 1));
    bs.forEach(b => bTelling.set(b, (bTelling.get(b) || 0) + 1));
    as.forEach(a => bs.forEach(b => {
      const k = a + '\u0000' + b;
      paren.set(k, (paren.get(k) || 0) + 1);
    }));
  }
  if (!n) return [];

  const uit = [];
  for (const [k, samenAantal] of paren.entries()) {
    const [a, b] = k.split('\u0000');
    const aTot = aTelling.get(a) || 0;
    const bTot = bTelling.get(b) || 0;
    if (aTot < DREMPELS.samenval) continue;
    const kansBgegevenA = samenAantal / aTot;
    const kansB = bTot / n;
    if (!kansB) continue;
    uit.push({
      a, b,
      aLabel: soortA ? catLabel(soortA, a) : a,
      bLabel: soortB ? catLabel(soortB, b) : b,
      samen: samenAantal, aTotaal: aTot,
      kans: kansBgegevenA,
      lift: kansBgegevenA / kansB,
    });
  }
  return uit.sort((x, y) => y.lift - x.lift);
}

/* ----------------------------------------------------------- CORRELATIE */

/** Pearson r. Geeft null als er te weinig variatie of te weinig punten is. */
export function pearson(paren) {
  const n = paren.length;
  if (n < 3) return null;
  const xs = paren.map(p => p[0]), ys = paren.map(p => p[1]);
  const mx = gemiddelde(xs), my = gemiddelde(ys);
  let teller = 0, sx = 0, sy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx, dy = ys[i] - my;
    teller += dx * dy; sx += dx * dx; sy += dy * dy;
  }
  if (sx === 0 || sy === 0) return null;
  return teller / Math.sqrt(sx * sy);
}

/**
 * Correleert twee metingen op dagniveau (dagcheck-in tegen wat er die dag speelde).
 * @returns { r, n } of null
 */
export function dagCorrelatie(entries, padX, padY) {
  const perDagX = new Map(), perDagY = new Map();
  for (const e of entries) {
    const d = lokaleDatum(e);
    const x = pad(e, padX), y = pad(e, padY);
    if (typeof x === 'number') { if (!perDagX.has(d)) perDagX.set(d, []); perDagX.get(d).push(x); }
    if (typeof y === 'number') { if (!perDagY.has(d)) perDagY.set(d, []); perDagY.get(d).push(y); }
  }
  const paren = [];
  for (const [d, xs] of perDagX.entries()) {
    if (!perDagY.has(d)) continue;
    paren.push([gemiddelde(xs), gemiddelde(perDagY.get(d))]);
  }
  if (paren.length < DREMPELS.correlatie) return null;
  const r = pearson(paren);
  return r === null ? null : { r: afgerond(r, 2), n: paren.length };
}

/* ------------------------------------------------------------- OVERZICHT */

export function samenvatting(entries) {
  const dagen = new Set(entries.map(lokaleDatum));
  const soorten = new Map();
  for (const e of entries) soorten.set(e.kind, (soorten.get(e.kind) || 0) + 1);

  const intensiteiten = entries.map(e => pad(e, 'emotie.intensiteit')).filter(v => typeof v === 'number');
  const zelfcompassie = entries.map(e => pad(e, 'act.zelfcompassie')).filter(v => typeof v === 'number');

  let kort = 0, lang = 0;
  for (const e of entries) {
    const t = pad(e, 'gedrag.termijn');
    if (t === 'kort') kort++; else if (t === 'lang') lang++;
  }

  const positief = entries.filter(e => e.positief).length;
  const gezondGekozen = entries.filter(e => pad(e, 'positief.type') === 'gezond_gekozen' ||
    pad(e, 'schemawerk.modus') === 'gezonde_volwassene').length;

  return {
    totaal: entries.length,
    dagen: dagen.size,
    soorten,
    gemIntensiteit: afgerond(gemiddelde(intensiteiten), 1),
    gemZelfcompassie: afgerond(gemiddelde(zelfcompassie), 1),
    kort, lang,
    positief, gezondGekozen,
    reeks: huidigeReeks(entries),
  };
}

/** Aantal aaneengesloten dagen tot vandaag met minstens één invoer. */
export function huidigeReeks(entries) {
  const dagen = new Set(entries.map(lokaleDatum));
  let reeks = 0;
  const d = new Date();
  for (;;) {
    const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (dagen.has(ds)) { reeks++; d.setDate(d.getDate() - 1); }
    else if (reeks === 0 && ds === new Date().toISOString().slice(0, 10)) { d.setDate(d.getDate() - 1); }
    else break;
    if (reeks > 400) break;
  }
  return reeks;
}

/** Verdeling van emoties over de vijf families. */
export function emotieFamilies(entries) {
  const fam = new Map();
  let totaal = 0;
  const opId = new Map(EMOTIES.map(e => [e.id, e.familie]));
  for (const e of entries) {
    const ids = [];
    const p = pad(e, 'emotie.primair');
    if (p) ids.push(p);
    const s = pad(e, 'emotie.secundair');
    if (Array.isArray(s)) ids.push(...s);
    for (const id of ids) {
      const f = opId.get(id);
      if (!f) continue;
      fam.set(f, (fam.get(f) || 0) + 1);
      totaal++;
    }
  }
  return { families: fam, totaal };
}

/** Verdeling van schema's over de vijf domeinen — laat zien waar het zwaartepunt ligt. */
export function schemaDomeinen(entries) {
  const opId = new Map(SCHEMAS.map(s => [s.id, s.domein]));
  const dom = new Map();
  let totaal = 0;
  for (const e of entries) {
    const s = pad(e, 'schemawerk.schema');
    if (!s) continue;
    const d = opId.get(s);
    if (!d) continue;
    dom.set(d, (dom.get(d) || 0) + 1);
    totaal++;
  }
  return [...dom.entries()]
    .map(([id, aantal]) => ({ id, label: SCHEMA_DOMEINEN[id] ? SCHEMA_DOMEINEN[id].label : id, aantal, deel: totaal ? aantal / totaal : 0 }))
    .sort((a, b) => b.aantal - a.aantal);
}

/** Verhouding tussen kind-, coping-, ouder- en gezonde modi. */
export function modusBalans(entries) {
  const opId = new Map(MODI.map(m => [m.id, m.cat]));
  const cats = new Map();
  let totaal = 0;
  for (const e of entries) {
    const m = pad(e, 'schemawerk.modus');
    if (!m) continue;
    const c = opId.get(m);
    if (!c) continue;
    cats.set(c, (cats.get(c) || 0) + 1);
    totaal++;
  }
  return { cats, totaal };
}

/** Werkt het uitpluizen van gedachten? Geloofwaardigheid voor tegenover na. */
export function gedachteVerschuiving(entries) {
  const paren = [];
  for (const e of entries) {
    const voor = pad(e, 'cognitie.geloofwaardigheid');
    const na = pad(e, 'cognitie.geloofwaardigheidNa');
    if (typeof voor === 'number' && typeof na === 'number') paren.push({ voor, na, verschil: voor - na });
  }
  if (!paren.length) return null;
  return {
    n: paren.length,
    gemVoor: afgerond(gemiddelde(paren.map(p => p.voor)), 0),
    gemNa: afgerond(gemiddelde(paren.map(p => p.na)), 0),
    gemDaling: afgerond(gemiddelde(paren.map(p => p.verschil)), 0),
  };
}

/* -------------------------------------------------------------- INZICHTEN */

const CONTEXT_LABEL = { slaap: 'slecht slapen', energie: 'lage energie', spanning: 'hoge spanning', stemming: 'sombere stemming' };

/**
 * Zet de statistiek om in leesbare zinnen. Levert alleen iets op als de
 * drempels gehaald worden — bij weinig data blijft de lijst bewust leeg.
 */
export function inzichten(entries) {
  const uit = [];

  // 1. Trigger die opvallend vaak bij een bepaalde modus hoort
  for (const p of samenval(entries, 'situatie.trigger', 'trigger', 'schemawerk.modus', 'modus')) {
    if (p.lift < DREMPELS.samenvalLift || p.samen < 3) continue;
    uit.push({
      soort: 'patroon',
      tekst: `Als de aanleiding <b>${p.aLabel.toLowerCase()}</b> is, schiet je opvallend vaak in <b>${p.bLabel}</b>.`,
      meta: `${p.samen} van de ${p.aTotaal} keer — ${Math.round(p.lift * 10) / 10}× vaker dan gemiddeld`,
      score: p.lift,
    });
    if (uit.length >= 3) break;
  }

  // 2. Schema dat vaak samengaat met een bepaalde copingmodus
  for (const p of samenval(entries, 'schemawerk.schema', 'schema', 'schemawerk.modus', 'modus')) {
    if (p.lift < DREMPELS.samenvalLift || p.samen < 3) continue;
    uit.push({
      soort: 'patroon',
      tekst: `Het schema <b>${p.aLabel}</b> gaat bij jou meestal samen met de modus <b>${p.bLabel}</b>.`,
      meta: `${p.samen} van de ${p.aTotaal} keer`,
      score: p.lift,
    });
    break;
  }

  // 3. Emotie die vaak op een bepaalde plek in het lichaam zit
  for (const p of samenval(entries, 'emotie.primair', 'emotie', 'emotie.lichaam', 'lichaam')) {
    if (p.lift < DREMPELS.samenvalLift || p.samen < 3) continue;
    uit.push({
      soort: 'lichaam',
      tekst: `<b>${p.aLabel}</b> voel je meestal in: <b>${p.bLabel.toLowerCase()}</b>. Dat is een bruikbaar vroeg signaal.`,
      meta: `${p.samen} van de ${p.aTotaal} keer`,
      score: p.lift,
    });
    break;
  }

  // 4. Context die samenhangt met intensiteit
  for (const veld of ['slaap', 'energie', 'spanning', 'stemming']) {
    const c = dagCorrelatie(entries, 'context.' + veld, 'emotie.intensiteit');
    if (!c || Math.abs(c.r) < DREMPELS.correlatieR) continue;
    const richting = c.r < 0
      ? `Op dagen met een <b>lagere score op ${veld}</b> zijn je momenten heftiger.`
      : `Een <b>hogere score op ${veld}</b> gaat bij jou samen met heftigere momenten.`;
    uit.push({
      soort: 'context',
      tekst: richting + ' Dit is een samenhang, geen oorzaak.',
      meta: `r = ${c.r} over ${c.n} dagen`,
      score: Math.abs(c.r) + 1,
    });
    break;
  }

  // 5. Zelfcompassie tegenover straffende ouder
  const zc = entries.map(e => pad(e, 'act.zelfcompassie')).filter(v => typeof v === 'number');
  const straf = entries.filter(e => pad(e, 'schemawerk.modus') === 'straffende_ouder').length;
  if (zc.length >= 5) {
    const gem = gemiddelde(zc);
    if (gem <= 4) {
      uit.push({
        soort: 'zorg',
        tekst: `Je behandelt jezelf gemiddeld <b>hard</b> tijdens moeilijke momenten (${afgerond(gem, 1)}/10)${straf >= 3 ? `, en de <b>Straffende Ouder</b> kwam ${straf} keer langs` : ''}.`,
        meta: `over ${zc.length} invoeren`,
        score: 3,
      });
    } else if (gem >= 6.5) {
      uit.push({
        soort: 'goed',
        tekst: `Je bent mild voor jezelf tijdens moeilijke momenten (${afgerond(gem, 1)}/10). Dat is precies wat een oud patroon verzwakt.`,
        meta: `over ${zc.length} invoeren`,
        score: 2,
      });
    }
  }

  // 6. Werkt het uitpluizen van gedachten?
  const gv = gedachteVerschuiving(entries);
  if (gv && gv.n >= 3 && gv.gemDaling >= 10) {
    uit.push({
      soort: 'goed',
      tekst: `Als je een gedachte uitpluist, zakt de geloofwaardigheid gemiddeld van <b>${gv.gemVoor}%</b> naar <b>${gv.gemNa}%</b>. Dit werkt voor jou.`,
      meta: `${gv.n} uitgewerkte gedachten`,
      score: 2.5,
    });
  }

  // 7. Functie van je acties
  const fx = frequenties(entries, 'gedrag.functie', 'actieFunctie');
  const totFx = fx.reduce((s, f) => s + f.aantal, 0);
  if (totFx >= 6) {
    const opbouwen = fx.find(f => f.id === 'opbouwen');
    const deel = opbouwen ? opbouwen.aantal / totFx : 0;
    if (deel >= 0.4) {
      uit.push({
        soort: 'goed',
        tekst: `<b>${Math.round(deel * 100)}%</b> van je acties was gericht op iets opbouwen in plaats van ongemak wegduwen.`,
        meta: `over ${totFx} geregistreerde acties`,
        score: 2,
      });
    } else if (deel <= 0.2) {
      uit.push({
        soort: 'patroon',
        tekst: `Je acties gaan vooral naar <b>ongemak dempen of controleren</b> (${Math.round((1 - deel) * 100)}%). Dat helpt op de korte termijn en houdt het patroon in stand.`,
        meta: `over ${totFx} geregistreerde acties`,
        score: 2.5,
      });
    }
  }

  // 8. Dagritme
  const ritme = dagritme(entries);
  if (ritme.totaal >= 10 && ritme.max >= 3) {
    let besteWd = 0, besteBlok = 0;
    for (let w = 0; w < 7; w++) for (let b = 0; b < 6; b++) {
      if (ritme.raster[w][b] === ritme.max) { besteWd = w; besteBlok = b; }
    }
    const dagNaam = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'][besteWd];
    uit.push({
      soort: 'ritme',
      tekst: `De meeste invoeren vallen op <b>${dagNaam} tussen ${RITME_BLOKKEN[besteBlok]} uur</b>.`,
      meta: `${ritme.max} van de ${ritme.totaal} invoeren`,
      score: 1.5,
    });
  }

  return uit.sort((a, b) => b.score - a.score).slice(0, 6);
}

/** Hoeveel data is er nodig voordat het dashboard echt iets kan zeggen? */
export function dataRijpheid(entries) {
  const dagen = new Set(entries.map(lokaleDatum)).size;
  const metContext = entries.filter(e => e.context).length;
  const metEmotie = entries.filter(e => e.emotie && e.emotie.primair).length;
  const metSchema = entries.filter(e => e.schemawerk && e.schemawerk.schema).length;
  return {
    dagen, metContext, metEmotie, metSchema,
    genoegVoorPatronen: entries.length >= 10,
    genoegVoorCorrelatie: dagen >= DREMPELS.correlatie,
  };
}
