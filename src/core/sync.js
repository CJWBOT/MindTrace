/**
 * sync.js — synchronisatie naar Google Sheets.
 *
 * Ontwerpregels:
 *  - Data staat altijd eerst lokaal. Sync is een extra, nooit de bewaarplek.
 *  - Een invoer telt pas als verzonden bij een bevestigd antwoord van het
 *    script. Elke twijfel laat hem in de wachtrij staan.
 *  - Het adres moet een Google Apps Script zijn; andere URL's worden geweigerd.
 *  - Een gedeeld geheim (door jou ingesteld, alleen op dit toestel bewaard)
 *    zorgt dat niet iedereen met de URL naar je Sheet kan schrijven.
 *  - Payload gaat chronologisch op gebeurtenismoment de deur uit.
 */

import { store, nogNietGesynct, markeerGesynct, bewaarInstellingen } from './store.js';
import { naarPlat, sorteerChronologisch } from './model.js';

const CHUNK = 25;
const TIMEOUT_MS = 20000;

export const syncState = {
  bezig: false,
  laatste: null,   // { tijd, status, aantal }
};

/** Alleen een Apps Script Web App is een geldig doel. */
export function geldigeSheetUrl(u) {
  if (typeof u !== 'string') return false;
  return /^https:\/\/script\.google\.com\/(a\/macros\/[^/]+\/|macros\/)s\/[A-Za-z0-9_-]+\/exec$/.test(u.trim());
}

export const STATUS_TEKST = {
  bevestigd: 'Bevestigd ontvangen',
  geweigerd: 'Geweigerd — controleer het gedeelde geheim en de implementatie',
  onbekend: 'Serverfout — blijft in de wachtrij',
  onbereikbaar: 'Geen verbinding — blijft in de wachtrij',
  'geen-url': 'Geen adres ingesteld',
  offline: 'Offline — blijft in de wachtrij',
  leeg: 'Niets te versturen',
};

function metTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(v => { clearTimeout(t); resolve(v); },
                 e => { clearTimeout(t); reject(e); });
  });
}

/**
 * Verstuurt één groep invoeren.
 * Geeft: 'bevestigd' | 'geweigerd' | 'onbekend' | 'onbereikbaar' | 'geen-url'
 */
export async function verstuurGroep(entries) {
  const url = store.instellingen.sheetUrl;
  if (!geldigeSheetUrl(url)) return 'geen-url';

  const payload = {
    geheim: store.instellingen.sheetGeheim || '',
    entries: sorteerChronologisch(entries).map(naarPlat),
  };

  try {
    // text/plain vermijdt een preflight-verzoek dat Apps Script niet beantwoordt.
    const res = await metTimeout(fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
    }), TIMEOUT_MS);

    if (!res || !res.ok) return 'onbekend';

    // Een HTTP 200 die eigenlijk een inlogpagina is, mag niet als succes tellen.
    let data = null;
    try { data = await res.json(); } catch (e) { return 'geweigerd'; }
    if (data && data.status === 'ok') return 'bevestigd';
    return 'geweigerd';

  } catch (e) {
    return 'onbereikbaar';
  }
}

/**
 * Werkt de wachtrij af. Markeert uitsluitend bevestigde invoeren als verzonden,
 * zodat er nooit stilletjes iets verdwijnt.
 */
export async function synchroniseer(opties) {
  opties = opties || {};
  if (syncState.bezig) return syncState.laatste;

  if (!geldigeSheetUrl(store.instellingen.sheetUrl)) {
    syncState.laatste = { tijd: nu(), status: 'geen-url', aantal: 0 };
    return syncState.laatste;
  }

  const wachtrij = sorteerChronologisch(nogNietGesynct());
  if (!wachtrij.length) {
    syncState.laatste = { tijd: nu(), status: 'leeg', aantal: 0 };
    return syncState.laatste;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    syncState.laatste = { tijd: nu(), status: 'offline', aantal: 0 };
    return syncState.laatste;
  }

  syncState.bezig = true;
  if (opties.opWijziging) opties.opWijziging();

  let verstuurd = 0;
  let status = 'leeg';

  try {
    for (let i = 0; i < wachtrij.length; i += CHUNK) {
      const groep = wachtrij.slice(i, i + CHUNK);
      status = await verstuurGroep(groep);
      if (status !== 'bevestigd') break;
      markeerGesynct(groep.map(e => e.id));
      verstuurd += groep.length;
    }
  } finally {
    syncState.bezig = false;
  }

  syncState.laatste = { tijd: nu(), status, aantal: verstuurd };
  if (opties.opWijziging) opties.opWijziging();
  return syncState.laatste;
}

function nu() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/* --------------------------------------------------------- AUTOMATISERING */

let timer = null;

/** Plant een synchronisatie iets later in, zodat snel achter elkaar loggen niet spamt. */
export function planSync(opWijziging) {
  if (!store.instellingen.autoSync) return;
  if (!geldigeSheetUrl(store.instellingen.sheetUrl)) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    synchroniseer({ opWijziging }).catch(e => console.error('Sync mislukt', e));
  }, 1200);
}

/** Koppelt automatische herkansing aan terugkerende verbinding en app-hervatting. */
export function startAutoSync(opWijziging) {
  window.addEventListener('online', () => planSync(opWijziging));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') planSync(opWijziging);
  });
  planSync(opWijziging);
}

/** Test de koppeling zonder een echte invoer te versturen. */
export async function testVerbinding() {
  const url = store.instellingen.sheetUrl;
  if (!geldigeSheetUrl(url)) return 'geen-url';
  try {
    const res = await metTimeout(fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ geheim: store.instellingen.sheetGeheim || '', ping: true }),
      redirect: 'follow',
    }), TIMEOUT_MS);
    if (!res || !res.ok) return 'onbekend';
    let data = null;
    try { data = await res.json(); } catch (e) { return 'geweigerd'; }
    return (data && data.status === 'ok') ? 'bevestigd' : 'geweigerd';
  } catch (e) {
    return 'onbereikbaar';
  }
}

export function bewaarSheetInstellingen(url, geheim, autoSync) {
  store.instellingen.sheetUrl = String(url || '').trim();
  store.instellingen.sheetGeheim = String(geheim || '').trim().slice(0, 128);
  if (typeof autoSync === 'boolean') store.instellingen.autoSync = autoSync;
  return bewaarInstellingen();
}
