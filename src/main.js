/**
 * main.js — start de app en bindt de schermen aan elkaar.
 */

import { store, laadAlles } from './core/store.js';
import { startAutoSync, planSync } from './core/sync.js';
import * as nav from './core/nav.js';
import { esc, groet, langDatum, isIOS, isStandalone } from './core/util.js';
import * as A from './core/analyse.js';

import { ico, kompasMerk, toast, toonFout, leegState } from './ui/components.js';
import * as Flow from './ui/flow.js';
import * as QLog from './ui/qlog.js';
import * as Dash from './ui/dashboard.js';
import * as Log from './ui/logboek.js';
import * as Inst from './ui/instellingen.js';
import { radar } from './ui/charts.js';

const TABS = [
  { id: 'vandaag', label: 'Vandaag', icoon: ico.vandaag },
  { id: 'analyse', label: 'Analyse', icoon: ico.analyse },
  { id: 'logboek', label: 'Logboek', icoon: ico.logboek },
  { id: 'instel',  label: 'Instellingen', icoon: ico.instel },
];

const app = { tab: 'vandaag', klaar: false };

/* ------------------------------------------------------------- TEKENEN */

function herteken() {
  try {
    tekenTopbar();
    tekenScherm();
    tekenTabbar();
  } catch (e) {
    console.error(e);
    toonFout(e && e.message ? e.message : String(e));
  }
}

function tekenTopbar() {
  const el = document.getElementById('topbar');
  if (!el) return;
  const wacht = store.instellingen.sheetUrl ? store.entries.filter(e => !store.syncedIds.has(e.id)).length : 0;
  el.innerHTML = `
    ${kompasMerk(26)}
    <div style="flex:1;min-width:0">
      <h1>MindTrace</h1>
      <div class="sub">${esc(groet())} · ${esc(langDatum())}</div>
    </div>
    ${wacht ? `<span class="pill" title="Wacht op synchronisatie">${ico.wolk()} ${wacht}</span>` : ''}`;
}

function tekenTabbar() {
  const el = document.getElementById('tabbar');
  if (!el) return;
  el.innerHTML = TABS.map(t => `
    <button type="button" class="${app.tab === t.id ? 'on' : ''}" onclick="window.__tab('${t.id}')"
      aria-current="${app.tab === t.id ? 'page' : 'false'}">
      ${t.icoon(app.tab === t.id)}<span class="lbl">${t.label}</span>
    </button>`).join('');
}

function tekenScherm() {
  const el = document.getElementById('scherm');
  if (!el) return;

  if (!app.klaar) {
    el.innerHTML = `<div style="padding:64px 0"><div class="spinner"></div></div>`;
    return;
  }

  if (app.tab === 'vandaag') el.innerHTML = Flow.flowState.actief ? Flow.render(herteken) : schermVandaag();
  else if (app.tab === 'analyse') el.innerHTML = Dash.render(herteken);
  else if (app.tab === 'logboek') el.innerHTML = Log.render(herteken);
  else if (app.tab === 'instel') el.innerHTML = Inst.render(herteken);
}

/* ---------------------------------------------------------- VANDAAG */

function schermVandaag() {
  const gedaan = Flow.checkinVandaag();
  const vandaag = new Date().toLocaleDateString('sv-SE');
  const vanDaag = store.entries.filter(e => new Date(e.occurredAt).toLocaleDateString('sv-SE') === vandaag);

  return `
    ${kaartInstalleren()}
    ${kaartCheckin(gedaan)}
    ${vanDaag.length ? kaartDagbeeld(vanDaag) : ''}
    <div class="section-title">Log een moment</div>
    <div class="chips two" style="gap:10px">
      ${QLog.QLOGS.map(q => `
        <button type="button" class="chip" style="min-height:76px;border-left:3px solid ${q.kleur}"
          onclick="window.__qlog('${q.id}')">
          <span style="display:flex;align-items:center;width:100%">
            <span style="flex:1;font-weight:600">${esc(q.titel)}</span>
          </span>
          <span class="chip-sub">${esc(q.sub)}</span>
        </button>`).join('')}
    </div>
    <p class="small muted" style="margin:14px 0 0;line-height:1.6">
      Twijfel je welke je moet kiezen? Neem <b>Moeilijk moment</b> voor iets wat je wilt begrijpen,
      en een losse log als je alleen snel iets wilt vastleggen.
    </p>`;
}

function kaartInstalleren() {
  if (isStandalone() || !Inst.setState.installPrompt) return '';
  return `<div class="card" style="border-color:var(--accent);background:var(--surface-2)">
    <h3>Zet MindTrace op je startscherm</h3>
    <p class="note">Opent zonder browserbalk, werkt offline en bewaart je gegevens beter.</p>
    <button class="btn btn-primary" type="button" onclick="window.__installeer()">Installeren</button>
  </div>`;
}

function kaartCheckin(gedaan) {
  if (gedaan) {
    return `<div class="hero" style="display:flex;align-items:center;gap:14px">
      <div style="width:42px;height:42px;border-radius:50%;background:var(--calm-soft);color:var(--calm);
        display:flex;align-items:center;justify-content:center;flex:none">${ico.vink()}</div>
      <div style="flex:1">
        <div style="font-weight:620;font-size:15px">Check-in gedaan</div>
        <div class="small muted">Je dagbeeld van vandaag staat genoteerd.</div>
      </div>
      <button class="linkbtn" type="button" onclick="window.__startFlow()">Opnieuw</button>
    </div>`;
  }
  return `<div class="hero">
    <div style="font-size:17px;font-weight:650;letter-spacing:-0.01em">Dagcheck-in</div>
    <p class="small muted" style="margin:5px 0 15px;line-height:1.55">
      Vier schuifjes over hoe je dag voelt, en één goed moment. Klaar in twee minuten.
    </p>
    <button class="btn btn-primary" type="button" onclick="window.__startFlow()">Beginnen</button>
  </div>`;
}

function kaartDagbeeld(vanDaag) {
  const s = A.samenvatting(vanDaag);
  const check = vanDaag.find(e => e.context);
  const kompas = A.kompasGemiddelde(vanDaag, store.instellingen.kompasDomeinen.length);
  const emoties = A.frequenties(vanDaag, 'emotie.primair', 'emotie');

  const regels = [];
  if (check && check.context) {
    const c = check.context;
    const dl = [];
    if (c.energie !== null) dl.push(`energie ${c.energie}`);
    if (c.spanning !== null) dl.push(`spanning ${c.spanning}`);
    if (c.stemming !== null) dl.push(`stemming ${c.stemming}`);
    if (dl.length) regels.push(dl.join(' · '));
  }
  if (emoties.length) regels.push(`Meest gevoeld: ${emoties[0].label}`);
  if (s.gemIntensiteit !== null) regels.push(`Gemiddelde intensiteit ${s.gemIntensiteit}`);
  if (s.positief) regels.push(`${s.positief} goed moment${s.positief === 1 ? '' : 'en'}`);

  return `<div class="card">
    <h3>Vandaag · ${vanDaag.length} invoer${vanDaag.length === 1 ? '' : 'en'}</h3>
    ${regels.length ? `<p class="small muted" style="margin:2px 0 0">${esc(regels.join(' · '))}</p>` : ''}
    ${kompas ? `<div style="margin-top:12px">${radar(kompas.scores, kompas.domeinen.length ? kompas.domeinen : store.instellingen.kompasDomeinen, 180)}</div>` : ''}
  </div>`;
}

/* ------------------------------------------------------------- ROUTING */

window.__tab = function (id) {
  // Vanaf een ander tabblad brengt de terugknop je eerst terug naar Vandaag,
  // pas daarna verlaat hij de app.
  if (id !== 'vandaag' && !nav.heeft('tab')) {
    nav.duw('tab', () => { app.tab = 'vandaag'; herteken(); return true; });
  } else if (id === 'vandaag' && nav.heeft('tab')) {
    nav.vergeet('tab');
  }
  app.tab = id;
  if (id !== 'instel') Inst.resetConcept();
  if (id !== 'vandaag') Flow.stopFlow();
  herteken();
  const sc = document.querySelector('.screen');
  if (sc) sc.scrollTop = 0;
};

window.__startFlow = function () {
  Flow.startFlow(herteken);
  herteken();
};

window.__qlog = function (soort) {
  QLog.open(soort, herteken);
};

window.__naSync = function () {
  planSync(() => { if (app.tab === 'instel') herteken(); else tekenTopbar(); });
};

/* --------------------------------------------------------------- START */

/** Android-snelkoppelingen: ?actie=checkin | moment | positief */
function voerSnelkoppelingUit() {
  let actie = null;
  try { actie = new URLSearchParams(location.search).get('actie'); } catch (e) { return; }
  if (!actie) return;
  // Parameter weer uit de adresbalk halen zodat herladen hem niet herhaalt.
  try { history.replaceState({}, '', location.pathname); } catch (e) {}
  if (actie === 'checkin') { Flow.startFlow(herteken); herteken(); return; }
  const geldig = QLog.QLOGS.some(q => q.id === actie);
  if (geldig) QLog.open(actie, herteken);
}

async function start() {
  nav.start();
  herteken();
  try {
    await laadAlles();
  } catch (e) {
    console.error('Laden mislukt', e);
    toonFout('Opgeslagen gegevens konden niet geladen worden: ' + (e.message || e));
  }
  app.klaar = true;
  herteken();

  if (store.migratieMelding) {
    toast(store.migratieMelding, 'ok');
    store.migratieMelding = null;
  }
  if (!store.opslagWerkt) {
    toast('Opslag niet beschikbaar — gegevens blijven niet bewaard', 'err');
  }

  startAutoSync(() => { if (app.tab === 'instel') herteken(); else tekenTopbar(); });
  registreerServiceWorker();
  voerSnelkoppelingUit();
  koppelToetsenbord();
}

/**
 * Android schuift het toetsenbord over de pagina. Zorg dat het veld waarin je
 * typt zichtbaar blijft, ook onder in een lang formulier.
 */
function koppelToetsenbord() {
  document.addEventListener('focusin', ev => {
    const el = ev.target;
    if (!el || !/^(TEXTAREA|INPUT)$/.test(el.tagName)) return;
    setTimeout(() => {
      try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    }, 320);
  });
}

function registreerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const veilig = location.protocol === 'https:' ||
    location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (!veilig) return;

  navigator.serviceWorker.register('./sw.js').then(reg => {
    // Nieuwe versie klaargezet: aanbieden in plaats van midden in een invoer
    // herladen. Pas na jouw tik neemt hij het over.
    reg.addEventListener('updatefound', () => {
      const nieuw = reg.installing;
      if (!nieuw) return;
      nieuw.addEventListener('statechange', () => {
        if (nieuw.state === 'installed' && navigator.serviceWorker.controller) {
          toonUpdateKnop(nieuw);
        }
      });
    });
  }).catch(e => console.warn('Service worker niet geregistreerd:', e));

  let herladen = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (herladen) return;
    herladen = true;
    location.reload();
  });
}

function toonUpdateKnop(worker) {
  const el = document.createElement('div');
  el.className = 'update-balk';
  el.innerHTML = '<span>Nieuwe versie beschikbaar</span><button type="button">Bijwerken</button>';
  el.querySelector('button').addEventListener('click', () => {
    worker.postMessage({ type: 'NEEM_OVER' });
    el.remove();
  });
  document.body.appendChild(el);
}

/* Fouten zichtbaar maken: op een telefoon is er geen console om in te kijken. */
window.addEventListener('error', ev => {
  toonFout(ev && ev.message ? ev.message : 'Onbekende fout');
});
window.addEventListener('unhandledrejection', ev => {
  const r = ev && ev.reason;
  toonFout(r && r.message ? r.message : String(r));
});

window.addEventListener('beforeinstallprompt', ev => {
  ev.preventDefault();
  Inst.setState.installPrompt = ev;
  herteken();
});

window.addEventListener('appinstalled', () => {
  Inst.setState.installPrompt = null;
  toast('MindTrace staat op je startscherm', 'ok');
  herteken();
});

window.__installeer = function () {
  const p = Inst.setState.installPrompt;
  if (!p) return;
  p.prompt();
  p.userChoice.then(() => { Inst.setState.installPrompt = null; herteken(); }).catch(() => {});
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start);
} else {
  start();
}
