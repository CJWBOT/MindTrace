/**
 * charts.js — alle visualisaties, in pure SVG.
 *
 * Geen grafiekbibliotheek: dat scheelt een halve megabyte, werkt offline en
 * geeft volledige controle over de kleuren van het ontwerpsysteem.
 * Elke functie geeft een string terug en gaat netjes om met te weinig data.
 */

import { esc, afgerond } from '../core/util.js';
import { RITME_BLOKKEN, RITME_DAGEN } from '../core/analyse.js';

const KLEUR = {
  accent: 'var(--accent)',
  calm: 'var(--calm)',
  lijn: 'var(--text-3)',
  raster: 'rgba(255,255,255,0.09)',
};

const FAM_KLEUR = {
  bedreiging: 'var(--fam-bedreiging)',
  grens: 'var(--fam-grens)',
  verlies: 'var(--fam-verlies)',
  zelfbeeld: 'var(--fam-zelfbeeld)',
  positief: 'var(--fam-positief)',
};

const FAM_LABEL = {
  bedreiging: 'Bedreiging', grens: 'Grens', verlies: 'Verlies',
  zelfbeeld: 'Zelfbeeld', positief: 'Positief',
};

function leeg(tekst) {
  return `<p class="small muted center" style="padding:18px 0;margin:0">${esc(tekst)}</p>`;
}

/* ----------------------------------------------------------------- RADAR */

/** Kompasroos: hoe goed past je gedrag per levensgebied bij wat je belangrijk vindt. */
export function radar(scores, labels, grootte) {
  const n = labels.length;
  if (!n || !scores.some(s => typeof s === 'number')) return leeg('Nog geen kompasmeting');
  const S = grootte || 230;
  const cx = S / 2, cy = S / 2, R = S / 2 - 46;
  const stap = (2 * Math.PI) / n;
  const punt = (r, i) => ({ x: cx + r * Math.sin(i * stap), y: cy - r * Math.cos(i * stap) });

  let ringen = '';
  [2.5, 5, 7.5, 10].forEach(ring => {
    const r = (ring / 10) * R;
    const p = Array.from({ length: n }, (_, i) => punt(r, i));
    ringen += `<polygon points="${p.map(q => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ')}"
      fill="none" stroke="${KLEUR.raster}" stroke-width="1"${ring === 10 ? '' : ' stroke-dasharray="2 3"'}/>`;
  });

  let assen = '';
  for (let i = 0; i < n; i++) {
    const p = punt(R, i);
    assen += `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="${KLEUR.raster}" stroke-width="1"/>`;
  }

  const dp = scores.map((s, i) => punt(((typeof s === 'number' ? s : 0) / 10) * R, i));
  const vlak = `<polygon points="${dp.map(q => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ')}"
    fill="var(--accent)" fill-opacity="0.22" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>`;
  const stippen = dp.map(q => `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="3.2" fill="var(--accent)"/>`).join('');

  let tekst = '';
  for (let i = 0; i < n; i++) {
    const p = punt(R + 17, i);
    const anker = Math.abs(p.x - cx) < 5 ? 'middle' : (p.x > cx ? 'start' : 'end');
    const kort = String(labels[i] || '').length > 15 ? String(labels[i]).slice(0, 14) + '…' : labels[i];
    const score = typeof scores[i] === 'number' ? scores[i] : '';
    tekst += `<text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" text-anchor="${anker}" dominant-baseline="middle"
      font-size="9.5" fill="var(--text-2)">${esc(kort)}</text>`;
    if (score !== '') {
      tekst += `<text x="${p.x.toFixed(1)}" y="${(p.y + 11).toFixed(1)}" text-anchor="${anker}" dominant-baseline="middle"
        font-size="9" font-weight="700" fill="var(--accent)">${score}</text>`;
    }
  }

  return `<svg viewBox="0 0 ${S} ${S}" width="100%" style="max-width:${S}px;overflow:visible;display:block;margin:0 auto">
    ${ringen}${assen}${vlak}${stippen}${tekst}</svg>`;
}

/* ----------------------------------------------------------------- TREND */

/** Verloop over tijd. Toont een vlak onder de lijn zodat de richting opvalt. */
export function trend(punten, opties) {
  opties = opties || {};
  if (!punten || punten.length < 2) return leeg(opties.leeg || 'Nog te weinig dagen voor een verloop');

  const W = 320, H = opties.hoogte || 120;
  const L = 26, R = 10, T = 10, B = 22;
  const minY = opties.minY !== undefined ? opties.minY : 0;
  const maxY = opties.maxY !== undefined ? opties.maxY : 10;
  const pw = W - L - R, ph = H - T - B;
  const kleur = opties.kleur || KLEUR.accent;

  const x = i => L + (punten.length === 1 ? pw / 2 : (i / (punten.length - 1)) * pw);
  const y = v => T + ph - ((Math.max(minY, Math.min(maxY, v)) - minY) / (maxY - minY)) * ph;

  let raster = '';
  [minY, (minY + maxY) / 2, maxY].forEach(v => {
    raster += `<line x1="${L}" y1="${y(v).toFixed(1)}" x2="${W - R}" y2="${y(v).toFixed(1)}"
      stroke="${KLEUR.raster}" stroke-width="1"/>
      <text x="${L - 6}" y="${y(v).toFixed(1)}" text-anchor="end" dominant-baseline="middle"
      font-size="8.5" fill="var(--text-3)">${afgerond(v, 0)}</text>`;
  });

  const lijn = punten.map((p, i) => `${x(i).toFixed(1)},${y(p.waarde).toFixed(1)}`).join(' ');
  const vlak = `${L},${(T + ph).toFixed(1)} ${lijn} ${x(punten.length - 1).toFixed(1)},${(T + ph).toFixed(1)}`;
  const stippen = punten.map((p, i) =>
    `<circle cx="${x(i).toFixed(1)}" cy="${y(p.waarde).toFixed(1)}" r="2.6" fill="${kleur}"/>`).join('');

  const idxs = punten.length <= 4
    ? punten.map((_, i) => i)
    : [0, Math.floor((punten.length - 1) / 2), punten.length - 1];
  const labels = idxs.map(i =>
    `<text x="${x(i).toFixed(1)}" y="${H - 5}" text-anchor="middle" font-size="8.5" fill="var(--text-3)">${esc(punten[i].label)}</text>`).join('');

  const grad = 'g' + Math.random().toString(36).slice(2, 7);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block">
    <defs><linearGradient id="${grad}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${kleur}" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="${kleur}" stop-opacity="0.02"/>
    </linearGradient></defs>
    ${raster}
    <polygon points="${vlak}" fill="url(#${grad})"/>
    <polyline points="${lijn}" fill="none" stroke="${kleur}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    ${stippen}${labels}
  </svg>`;
}

/* --------------------------------------------------------------- HEATMAP */

/** Dagritme: welke dagdelen en weekdagen zijn zwaar? */
export function heatmap(ritme) {
  if (!ritme || ritme.totaal < 4) return leeg('Nog te weinig invoeren voor een dagritme');
  const cel = 100 / (RITME_BLOKKEN.length + 1);

  let cellen = '';
  for (let w = 0; w < 7; w++) {
    for (let b = 0; b < RITME_BLOKKEN.length; b++) {
      const n = ritme.raster[w][b];
      const sterkte = ritme.max ? n / ritme.max : 0;
      const kleur = n === 0 ? 'rgba(255,255,255,0.045)' : `color-mix(in srgb, var(--accent) ${Math.round(18 + sterkte * 82)}%, transparent)`;
      cellen += `<rect x="${((b + 1) * cel).toFixed(2)}%" y="${(w * 13 + 10)}" width="${(cel - 1.2).toFixed(2)}%" height="11"
        rx="2.5" fill="${kleur}"><title>${RITME_DAGEN[w]} ${RITME_BLOKKEN[b]} uur: ${n}</title></rect>`;
    }
    cellen += `<text x="0" y="${w * 13 + 18.5}" font-size="8.5" fill="var(--text-3)">${RITME_DAGEN[w]}</text>`;
  }
  let kop = '';
  RITME_BLOKKEN.forEach((b, i) => {
    kop += `<text x="${((i + 1) * cel + (cel - 1.2) / 2).toFixed(2)}%" y="6" font-size="7.5"
      fill="var(--text-3)" text-anchor="middle">${b}</text>`;
  });

  return `<svg viewBox="0 0 300 105" width="100%" preserveAspectRatio="none" style="display:block;height:105px">
    ${kop}${cellen}</svg>`;
}

/* ---------------------------------------------------- EMOTIE-VERDELING */

/** Verhouding tussen de emotiefamilies, als één horizontale band. */
export function familieBand(verdeling) {
  if (!verdeling || !verdeling.totaal) return leeg('Nog geen emoties gelogd');
  const volgorde = ['bedreiging', 'grens', 'verlies', 'zelfbeeld', 'positief'];
  const delen = volgorde
    .map(f => ({ f, n: verdeling.families.get(f) || 0 }))
    .filter(d => d.n > 0);

  const band = delen.map(d =>
    `<div style="width:${(d.n / verdeling.totaal) * 100}%;background:${FAM_KLEUR[d.f]}" title="${FAM_LABEL[d.f]}: ${d.n}"></div>`).join('');

  const legenda = delen.map(d => `
    <span class="pill" style="background:transparent">
      <span style="width:9px;height:9px;border-radius:3px;background:${FAM_KLEUR[d.f]};display:inline-block"></span>
      ${esc(FAM_LABEL[d.f])} ${Math.round((d.n / verdeling.totaal) * 100)}%
    </span>`).join('');

  return `<div style="display:flex;height:12px;border-radius:99px;overflow:hidden;gap:2px">${band}</div>
    <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:10px">${legenda}</div>`;
}

/* ------------------------------------------------------------- BALANS */

/** Balk in twee richtingen, bijvoorbeeld korte tegenover lange termijn. */
export function balans(linksLabel, linksN, rechtsLabel, rechtsN, opties) {
  opties = opties || {};
  const tot = linksN + rechtsN;
  if (!tot) return leeg(opties.leeg || 'Nog geen keuzes geregistreerd');
  const pctR = Math.round((rechtsN / tot) * 100);
  return `<div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:6px">
      <span class="muted">${esc(linksLabel)}: ${linksN}</span>
      <span style="color:var(--calm)">${esc(rechtsLabel)}: ${rechtsN}</span>
    </div>
    <div style="display:flex;height:9px;border-radius:99px;overflow:hidden;background:rgba(255,255,255,0.08)">
      <div style="width:${100 - pctR}%;background:var(--text-3);opacity:0.5"></div>
      <div style="width:${pctR}%;background:var(--calm)"></div>
    </div>
    <p class="small muted" style="margin:8px 0 0">${pctR}% ${esc(opties.zin || 'aan de rechterkant')}</p>`;
}

/* ------------------------------------------------------------- MATRIX */

/**
 * Samenvalmatrix: welk paar komt vaker samen voor dan verwacht?
 * Toont alleen de sterkste verbanden — een volle matrix leest niemand.
 */
export function verbandenLijst(paren, opties) {
  opties = opties || {};
  const sterk = paren.filter(p => p.lift >= (opties.minLift || 1.4) && p.samen >= (opties.minSamen || 3)).slice(0, opties.limiet || 5);
  if (!sterk.length) return leeg(opties.leeg || 'Nog geen duidelijke verbanden — dat vraagt wat meer invoeren');

  return sterk.map(p => {
    const sterkte = Math.min(100, ((p.lift - 1) / 1.5) * 100);
    return `<div class="bar-row">
      <div class="bar-top">
        <span>${esc(p.aLabel)} <span class="muted">→</span> ${esc(p.bLabel)}</span>
        <span class="n">${p.samen}/${p.aTotaal}</span>
      </div>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.max(8, sterkte)}%"></div></div>
      <div class="small muted" style="margin-top:3px">${afgerond(p.lift, 1)}× vaker dan gemiddeld</div>
    </div>`;
  }).join('');
}

/* --------------------------------------------------------- VOOR EN NA */

/** Geloofwaardigheid van een gedachte voor en na het uitpluizen. */
export function voorNa(gv) {
  if (!gv) return leeg('Nog geen gedachten uitgewerkt');
  const bar = (pct, kleur) =>
    `<div style="flex:1"><div style="height:8px;border-radius:99px;background:rgba(255,255,255,0.08);overflow:hidden">
      <div style="width:${pct}%;height:100%;background:${kleur};border-radius:99px"></div></div></div>`;
  return `<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
      <span class="small muted" style="width:38px">Voor</span>${bar(gv.gemVoor, 'var(--fam-grens)')}
      <span class="small" style="width:34px;text-align:right">${gv.gemVoor}%</span>
    </div>
    <div style="display:flex;align-items:center;gap:10px">
      <span class="small muted" style="width:38px">Na</span>${bar(gv.gemNa, 'var(--calm)')}
      <span class="small" style="width:34px;text-align:right">${gv.gemNa}%</span>
    </div>
    <p class="small muted" style="margin:10px 0 0">Gemiddeld ${gv.gemDaling} procentpunt minder geloofwaardig, over ${gv.n} uitgewerkte gedachten.</p>`;
}

/* ------------------------------------------------------------- RINGEN */

/** Verdeling over modus-categorieën als gestapelde balk met legenda. */
export function modusBalansBalk(balansData) {
  if (!balansData || !balansData.totaal) return leeg('Nog geen modi gelogd');
  const orde = [
    ['kind', 'Kind', 'var(--fam-verlies)'],
    ['coping', 'Coping', 'var(--fam-bedreiging)'],
    ['ouder', 'Ouder', 'var(--fam-grens)'],
    ['volwassene', 'Gezond', 'var(--calm)'],
  ];
  const delen = orde.map(([id, lbl, kl]) => ({ id, lbl, kl, n: balansData.cats.get(id) || 0 })).filter(d => d.n > 0);
  const band = delen.map(d =>
    `<div style="width:${(d.n / balansData.totaal) * 100}%;background:${d.kl}"></div>`).join('');
  const legenda = delen.map(d => `<span class="pill" style="background:transparent">
      <span style="width:9px;height:9px;border-radius:3px;background:${d.kl};display:inline-block"></span>
      ${esc(d.lbl)} ${d.n}</span>`).join('');
  return `<div style="display:flex;height:12px;border-radius:99px;overflow:hidden;gap:2px">${band}</div>
    <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:10px">${legenda}</div>`;
}
