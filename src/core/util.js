/** util.js — kleine gedeelde helpers. Geen afhankelijkheden. */

/** Escapet alles wat als HTML in de DOM belandt. Altijd gebruiken bij gebruikerstekst. */
export function esc(v) {
  if (v === null || v === undefined) return '';
  return String(v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Escapet een waarde die binnen een HTML-attribuut tussen dubbele quotes staat. */
export const attr = esc;

export function kort(s, n) {
  s = String(s || '');
  return s.length > n ? s.slice(0, n).trim() + '…' : s;
}

export function $(sel, root) { return (root || document).querySelector(sel); }
export function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

/** Zet HTML in een element en geeft het element terug. */
export function zet(el, html) { if (el) el.innerHTML = html; return el; }

export function debounce(fn, ms) {
  let t = null;
  return function (...args) {
    if (t) clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), ms);
  };
}

/* ------------------------------------------------------------------ TIJD */

const DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

export function pad2(n) { return String(n).padStart(2, '0'); }

export function datumStr(d) {
  d = d instanceof Date ? d : new Date(d);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function vandaagStr() { return datumStr(new Date()); }

export function dagenGeleden(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return datumStr(d);
}

/** "Vandaag", "Gisteren", anders "maandag 4 augustus". */
export function dagLabel(ds) {
  if (ds === vandaagStr()) return 'Vandaag';
  if (ds === dagenGeleden(1)) return 'Gisteren';
  const d = new Date(ds + 'T12:00:00');
  return `${DAGEN[d.getDay()]} ${d.getDate()} ${MAANDEN[d.getMonth()]}`;
}

export function kortDatum(ds) {
  const p = String(ds).split('-');
  return p.length === 3 ? `${Number(p[2])}/${Number(p[1])}` : ds;
}

export function tijdStr(iso) {
  const d = new Date(iso);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** ISO-string naar de waarde die <input type="datetime-local"> verwacht (lokale tijd). */
export function naarLokaleInput(iso) {
  const d = iso ? new Date(iso) : new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** Waarde uit <input type="datetime-local"> terug naar ISO. */
export function vanLokaleInput(v) {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

export function groet() {
  const u = new Date().getHours();
  if (u < 6) return 'Goedenacht';
  if (u < 12) return 'Goedemorgen';
  if (u < 18) return 'Goedemiddag';
  return 'Goedenavond';
}

export function langDatum() {
  const d = new Date();
  return `${DAGEN[d.getDay()]} ${d.getDate()} ${MAANDEN[d.getMonth()]}`;
}

/* ------------------------------------------------------------- REKENWERK */

export function gemiddelde(lijst) {
  const g = lijst.filter(v => typeof v === 'number' && isFinite(v));
  if (!g.length) return null;
  return g.reduce((a, b) => a + b, 0) / g.length;
}

export function afgerond(v, n) {
  if (v === null || v === undefined || !isFinite(v)) return null;
  const f = Math.pow(10, n === undefined ? 1 : n);
  return Math.round(v * f) / f;
}

/** Waarde uit een genest object via 'a.b.c'. Geeft undefined als het pad breekt. */
export function pad(obj, path) {
  let cur = obj;
  for (const deel of path.split('.')) {
    if (cur === null || cur === undefined) return undefined;
    cur = cur[deel];
  }
  return cur;
}

/** iOS herkennen — daar is er geen installatieprompt en gelden andere regels. */
export function isIOS() {
  try {
    const ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  } catch (e) { return false; }
}

/**
 * Vervangt de HTML van een container, maar behoudt focus en cursorpositie
 * als het actieve element daarbinnen een tekstveld is met een id.
 *
 * Nodig omdat elementen die afhangen van getypte tekst (zoals een schuifje
 * dat pas verschijnt na het invullen van een alternatieve gedachte) alleen
 * zichtbaar worden na een herteken — maar een volledige herteken zou zonder
 * dit de cursor uit het tekstveld halen terwijl je nog aan het typen bent.
 */
export function versDOMMetFocus(containerId, html) {
  const el = document.getElementById(containerId);
  if (!el) return;

  const actief = document.activeElement;
  let bewaard = null;
  if (actief && el.contains(actief) && actief.id && /^(TEXTAREA|INPUT)$/.test(actief.tagName)) {
    bewaard = { id: actief.id, start: null, end: null };
    try { bewaard.start = actief.selectionStart; bewaard.end = actief.selectionEnd; } catch (e) { /* niet elk inputtype ondersteunt selectie */ }
  }

  el.innerHTML = html;

  if (bewaard) {
    const opnieuw = document.getElementById(bewaard.id);
    if (opnieuw) {
      opnieuw.focus();
      if (bewaard.start !== null) {
        try { opnieuw.setSelectionRange(bewaard.start, bewaard.end); } catch (e) { /* genegeerd */ }
      }
    }
  }
}

/** Draait de app als geïnstalleerde app (zonder browserbalk)? */
export function isStandalone() {
  try {
    return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  } catch (e) { return false; }
}
