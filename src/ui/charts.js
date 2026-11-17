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

/**
 * Kompasroos: hoe goed past je gedrag per levensgebied bij wat je belangrijk vindt.
 *
 * De domeinnamen vul je zelf in en kunnen dus lang zijn. In een SVG wordt
 * tekst niet afgebroken, waardoor lange namen werden afgekapt of tegen de
 * rand liepen. Daarom staat op de roos alleen een nummer per as, en staan de
 * volledige namen in een gewone HTML-lijst eronder — die breekt netjes af op
 * elke schermbreedte.
 */
export function radar(scores, labels, grootte) {
  const n = labels.length;
  if (!n || !scores.some(s => typeof s === 'number')) return leeg('Nog geen kompasmeting');
  const S = grootte || 230;
  const cx = S / 2, cy = S / 2, R = S / 2 - 26;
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
  const stippen = dp.map(q => `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="3.4" fill="var(--accent)"/>`).join('');

  // Genummerde badges aan het eind van elke as
  let badges = '';
  for (let i = 0; i < n; i++) {
    const p = punt(R + 13, i);
    badges += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="10" fill="var(--surface-3)" stroke="var(--line-strong)"/>
      <text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central"
      font-size="11" font-weight="700" fill="var(--text)">${i + 1}</text>`;
  }

  const legenda = labels.map((lbl, i) => {
    const sc = typeof scores[i] === 'number' ? scores[i] : null;
    return `<div class="kompas-rij">
      <span class="kompas-nr">${i + 1}</span>
      <span class="kompas-naam">${esc(lbl)}</span>
      <span class="kompas-score">${sc === null ? '–' : esc(String(sc))}</span>
      <span class="kompas-balk"><i style="width:${sc === null ? 0 : sc * 10}%"></i></span>
    </div>`;
  }).join('');

  return `<svg viewBox="0 0 ${S} ${S}" width="100%" role="img" aria-label="Levenskompas"
      style="max-width:${S}px;display:block;margin:0 auto">
    ${ringen}${assen}${vlak}${stippen}${badges}</svg>
    <div class="kompas-legenda">${legenda}</div>`;
}

/* ----------------------------------------------------------------- TREND */

/**
 * Verloop over tijd. De SVG schaalt met de breedte mee; de tekst is daarom zo
 * gekozen dat hij op een smalle telefoon nog ±11px groot is.
 */
export function trend(punten, opties) {
  opties = opties || {};
  if (!punten || punten.length < 2) return leeg(opties.leeg || 'Nog te weinig dagen voor een verloop');

  const W = 300, H = opties.hoogte || 140;
  const L = 28, R = 14, T = 12, B = 26;
  const FS = 12.5;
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
      <text x="${L - 7}" y="${y(v).toFixed(1)}" text-anchor="end" dominant-baseline="central"
      font-size="${FS}" fill="var(--text-3)">${afgerond(v, 0)}</text>`;
  });

  const lijn = punten.map((p, i) => `${x(i).toFixed(1)},${y(p.waarde).toFixed(1)}`).join(' ');
  const vlak = `${L},${(T + ph).toFixed(1)} ${lijn} ${x(punten.length - 1).toFixed(1)},${(T + ph).toFixed(1)}`;
  const stippen = punten.map((p, i) =>
    `<circle cx="${x(i).toFixed(1)}" cy="${y(p.waarde).toFixed(1)}" r="3" fill="${kleur}"><title>${esc(p.label)}: ${p.waarde}</title></circle>`).join('');

  const idxs = punten.length <= 3
    ? punten.map((_, i) => i)
    : [0, Math.floor((punten.length - 1) / 2), punten.length - 1];
  const labels = idxs.map((i, k) => {
    // Eerste label links uitlijnen, laatste rechts: anders lopen ze over de rand.
    const anker = k === 0 ? 'start' : (k === idxs.length - 1 ? 'end' : 'middle');
    return `<text x="${x(i).toFixed(1)}" y="${H - 6}" text-anchor="${anker}" font-size="${FS}" fill="var(--text-3)">${esc(punten[i].label)}</text>`;
  }).join('');

  const laatste = punten[punten.length - 1];
  const grad = 'g' + Math.random().toString(36).slice(2, 7);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block">
    <defs><linearGradient id="${grad}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${kleur}" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="${kleur}" stop-opacity="0.02"/>
    </linearGradient></defs>
    ${raster}
    <polygon points="${vlak}" fill="url(#${grad})"/>
    <polyline points="${lijn}" fill="none" stroke="${kleur}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    ${stippen}${labels}
  </svg>
  <p class="small muted" style="margin:6px 0 0">Laatste: <b style="color:var(--text)">${esc(String(laatste.waarde))}</b> op ${esc(laatste.label)} · ${punten.length} dagen</p>`;
}

/* --------------------------------------------------------------- HEATMAP */

/**
 * Dagritme: welke dagdelen en weekdagen zijn zwaar?
 * Als HTML-raster in plaats van een uitgerekte SVG, zodat de labels scherp en
 * op normale grootte blijven, en ieder vakje het aantal toont.
 */
export function heatmap(ritme) {
  if (!ritme || ritme.totaal < 4) return leeg('Nog te weinig invoeren voor een dagritme');

  let html = '<div class="ritme"><span></span>';
  RITME_BLOKKEN.forEach(b => { html += `<span class="ritme-kop">${esc(b)}</span>`; });
  // Weekvolgorde ma..zo is voor de meeste mensen natuurlijker dan zo..za
  [1, 2, 3, 4, 5, 6, 0].forEach(w => {
    html += `<span class="ritme-dag">${esc(RITME_DAGEN[w])}</span>`;
    for (let b = 0; b < RITME_BLOKKEN.length; b++) {
      const n = ritme.raster[w][b];
      const sterkte = ritme.max ? n / ritme.max : 0;
      const bg = n === 0 ? 'rgba(255,255,255,0.045)' : `color-mix(in srgb, var(--accent) ${Math.round(18 + sterkte * 82)}%, transparent)`;
      const fg = sterkte > 0.55 ? '#241605' : 'var(--text-2)';
      html += `<span class="ritme-cel" style="background:${bg};color:${fg}"
        title="${esc(RITME_DAGEN[w])} ${esc(RITME_BLOKKEN[b])} uur: ${n}">${n || ''}</span>`;
    }
  });
  html += '</div><p class="small muted" style="margin:8px 0 0">Blokken van 4 uur. Het getal is het aantal invoeren.</p>';
  return html;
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
