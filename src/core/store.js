/**
 * store.js — alles wat op het apparaat bewaard blijft.
 *
 * Uitgangspunten:
 *  - Data gaat nooit verloren door een mislukte schrijfactie: eerst serialiseren,
 *    dan pas wegschrijven, en bij een fout blijft de oude versie staan.
 *  - De app werkt door als opslag stuk is; hij meldt het en gaat verder in
 *    het geheugen. Beter een sessie zonder opslag dan een wit scherm.
 */

import { migreerDataset, sorteerChronologisch, maakEntry, heeftInhoud, voegSamen } from './model.js';
import { DEFAULT_KOMPAS_DOMEINEN } from '../data/catalog.js';

const K_ENTRIES  = 'mindtrace:entries';
const K_SETTINGS = 'mindtrace:settings';
const K_SYNCED   = 'mindtrace:synced';

// Sleutels van eerdere versies, toen de app nog Kompas heette.
// Die worden eenmalig gelezen zodat bestaande gegevens gewoon meekomen.
const OUD_ENTRIES  = 'kompas2:entries';
const OUD_SETTINGS = 'kompas2:settings';
const OUD_SYNCED   = 'kompas2:synced';
const K_V1         = 'kompas:entries';   // alleroudste versie

export const STANDAARD_INSTELLINGEN = {
  kompasDomeinen: DEFAULT_KOMPAS_DOMEINEN.slice(),
  sheetUrl: '',
  sheetGeheim: '',
  autoSync: true,
  toonUitleg: true,
};

let _beschikbaar = null;
function opslagWerkt() {
  if (_beschikbaar !== null) return _beschikbaar;
  try {
    const k = '__mindtrace_test__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    _beschikbaar = true;
  } catch (e) {
    _beschikbaar = false;
  }
  return _beschikbaar;
}

function lees(sleutel) {
  if (!opslagWerkt()) return null;
  try { return localStorage.getItem(sleutel); } catch (e) { return null; }
}

function schrijf(sleutel, waarde) {
  if (!opslagWerkt()) return false;
  try { localStorage.setItem(sleutel, waarde); return true; }
  catch (e) { console.error('Opslaan mislukt', e); return false; }
}

/* ------------------------------------------------------------------ STATE */

export const store = {
  entries: [],
  syncedIds: new Set(),
  instellingen: Object.assign({}, STANDAARD_INSTELLINGEN),
  opslagBeschermd: null,
  opslagWerkt: true,
  migratieMelding: null,
};

/* ------------------------------------------------------------------ LADEN */

export async function laadAlles() {
  store.opslagWerkt = opslagWerkt();
  store.migratieMelding = null;

  // Instellingen — de oude Kompas-sleutel telt ook, tot er onder de nieuwe
  // naam iets bewaard is.
  const rawS = lees(K_SETTINGS) || lees(OUD_SETTINGS);
  if (rawS) {
    try {
      const s = JSON.parse(rawS);
      const uit = Object.assign({}, STANDAARD_INSTELLINGEN);
      if (Array.isArray(s.kompasDomeinen) && s.kompasDomeinen.length === 6) uit.kompasDomeinen = s.kompasDomeinen.map(String);
      if (typeof s.sheetUrl === 'string') uit.sheetUrl = s.sheetUrl;
      if (typeof s.sheetGeheim === 'string') uit.sheetGeheim = s.sheetGeheim;
      if (typeof s.autoSync === 'boolean') uit.autoSync = s.autoSync;
      if (typeof s.toonUitleg === 'boolean') uit.toonUitleg = s.toonUitleg;
      store.instellingen = uit;
      if (!lees(K_SETTINGS)) bewaarInstellingen();
    } catch (e) { console.error('Instellingen onleesbaar, standaardwaarden gebruikt', e); }
  }

  // Invoeren: eerst de eigen sleutel, dan die van de Kompas-versies.
  const rawE = lees(K_ENTRIES) || lees(OUD_ENTRIES);
  if (rawE) {
    try {
      const res = migreerDataset(JSON.parse(rawE));
      store.entries = res.entries;
      if (!lees(K_ENTRIES) && res.entries.length) {
        store.migratieMelding = `${res.entries.length} invoer(en) uit de vorige versie overgenomen`;
        bewaarEntries();
      }
    } catch (e) {
      console.error('Invoeren onleesbaar', e);
      store.entries = [];
    }
  } else {
    // Eerste start van v2: kijk of er data van v1 klaarstaat en neem die over.
    const rawV1 = lees(K_V1);
    if (rawV1) {
      try {
        const res = migreerDataset(JSON.parse(rawV1));
        if (res.entries.length) {
          store.entries = res.entries;
          store.migratieMelding = `${res.entries.length} invoer(en) uit de vorige versie overgenomen`;
          await bewaarEntries();
        }
      } catch (e) { console.error('Migratie uit v1 mislukt', e); }
    }
  }

  // Sync-boekhouding — ook overnemen, anders zou alles opnieuw verstuurd
  // worden (het Apps Script dedupliceert, maar het hoeft niet).
  const rawSy = lees(K_SYNCED) || lees(OUD_SYNCED);
  if (rawSy) {
    try {
      const lijst = JSON.parse(rawSy);
      if (Array.isArray(lijst)) store.syncedIds = new Set(lijst.filter(x => typeof x === 'string'));
      if (!lees(K_SYNCED)) bewaarSynced();
    } catch (e) { store.syncedIds = new Set(); }
  }

  // Vraag iOS/Android om de opslag niet op te ruimen bij ruimtegebrek.
  try {
    if (navigator.storage && navigator.storage.persist) {
      store.opslagBeschermd = await navigator.storage.persist();
    }
  } catch (e) { store.opslagBeschermd = null; }
}

/* --------------------------------------------------------------- BEWAREN */

export function bewaarEntries() {
  return schrijf(K_ENTRIES, JSON.stringify(store.entries));
}

export function bewaarInstellingen() {
  return schrijf(K_SETTINGS, JSON.stringify(store.instellingen));
}

export function bewaarSynced() {
  return schrijf(K_SYNCED, JSON.stringify([...store.syncedIds]));
}

/* ------------------------------------------------------------- MUTATIES */

/** Voegt een nieuwe invoer toe. Geeft de bewaarde entry terug, of null als hij leeg was. */
export function voegToe(ruw) {
  const entry = maakEntry(ruw);
  if (!heeftInhoud(entry)) return null;
  store.entries.push(entry);
  store.entries = sorteerChronologisch(store.entries);
  bewaarEntries();
  return entry;
}

export function verwijder(id) {
  const voor = store.entries.length;
  store.entries = store.entries.filter(e => e.id !== id);
  store.syncedIds.delete(id);
  bewaarEntries();
  bewaarSynced();
  return store.entries.length < voor;
}

export function wisAlles() {
  store.entries = [];
  store.syncedIds = new Set();
  bewaarEntries();
  bewaarSynced();
}

/** Herstelt uit een back-up. Bestaande invoeren blijven, duplicaten worden overgeslagen. */
export function herstelUitBackup(ruweLijst) {
  const res = migreerDataset(ruweLijst);
  const samen = voegSamen(store.entries, res.entries);
  store.entries = samen.entries;
  bewaarEntries();
  return { toegevoegd: samen.toegevoegd, gemigreerd: res.gemigreerd, overgeslagen: res.overgeslagen };
}

/* ---------------------------------------------------------------- QUERIES */

export function nogNietGesynct() {
  return store.entries.filter(e => !store.syncedIds.has(e.id));
}

export function markeerGesynct(ids) {
  ids.forEach(id => store.syncedIds.add(id));
  bewaarSynced();
}

export function vergeetSync() {
  store.syncedIds = new Set();
  bewaarSynced();
}

export function entriesVanDag(datumStr) {
  return store.entries.filter(e => e.occurredAt.slice(0, 10) === datumStr ||
    new Date(e.occurredAt).toLocaleDateString('sv-SE') === datumStr);
}
