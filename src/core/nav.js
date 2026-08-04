/**
 * nav.js — omgaan met de terugknop van Android.
 *
 * Zonder dit sluit de terugknop (of de terugveeg) de hele app, ook midden in
 * een invoer. Dat is op Android de meest voorkomende manier om werk kwijt te
 * raken in een web-app.
 *
 * Werking: elke laag die "open" is — een onderblad, een uitleg, een wizard —
 * duwt een item op de geschiedenis. De terugknop haalt dat item eraf en de
 * bovenste laag handelt het af.
 *
 * Een sluitfunctie mag `false` teruggeven: dan is de terugknop afgehandeld
 * (bijvoorbeeld een stap terug in een wizard) maar blijft de laag open, en
 * wordt het geschiedenis-item hersteld.
 */

const lagen = [];

/** Niet elke omgeving heeft een bruikbare geschiedenis (webviews, tests). */
function heeftGeschiedenis() {
  try { return typeof history !== 'undefined' && typeof history.pushState === 'function'; }
  catch (e) { return false; }
}

function veilig(fn) {
  try { return fn(); } catch (e) { console.error('Terugknop-afhandeling mislukt', e); return true; }
}

/**
 * Registreert een open laag.
 * @param {string} soort   'sheet' | 'tip' | 'flow' | 'tab'
 * @param {Function} sluit geeft false terug als de laag open moet blijven
 */
export function duw(soort, sluit) {
  lagen.push({ soort, sluit });
  if (!heeftGeschiedenis()) return;
  try { history.pushState({ kompasLaag: lagen.length }, ''); } catch (e) { /* niet beschikbaar */ }
}

/** Is er al een laag van dit soort? Voorkomt stapelen bij tabwissels. */
export function heeft(soort) {
  return lagen.some(l => l.soort === soort);
}

export function aantal() { return lagen.length; }

/**
 * Sluit de bovenste laag alsof de gebruiker op terug drukte.
 * Alle sluitknoppen in de app lopen hierlangs, zodat er maar één route is.
 */
export function terug() {
  if (!lagen.length) return;
  if (!heeftGeschiedenis()) {
    // Zonder geschiedenis zelf afhandelen, zodat sluiten altijd werkt.
    const boven = lagen[lagen.length - 1];
    if (veilig(boven.sluit) !== false) lagen.pop();
    return;
  }
  try { history.back(); } catch (e) { /* genegeerd */ }
}

/**
 * Verwijdert lagen zonder de geschiedenis te raken. Alleen gebruiken als de
 * laag al weg is door een andere route (bijvoorbeeld na opslaan).
 */
export function vergeet(soort) {
  for (let i = lagen.length - 1; i >= 0; i--) {
    if (lagen[i].soort !== soort) continue;
    lagen.splice(i, 1);
    if (heeftGeschiedenis()) { try { history.back(); } catch (e) {} }
    return;
  }
}

function opPopstate() {
  if (!lagen.length) return;   // niets open: de browser mag de app verlaten
  const boven = lagen[lagen.length - 1];
  const klaar = veilig(boven.sluit);
  if (klaar === false) {
    // Laag blijft open (bijvoorbeeld een stap terug): geschiedenis herstellen.
    if (heeftGeschiedenis()) { try { history.pushState({ kompasLaag: lagen.length }, ''); } catch (e) {} }
  } else {
    lagen.pop();
  }
}

export function start() {
  try { window.addEventListener('popstate', opPopstate); } catch (e) { /* genegeerd */ }
}
