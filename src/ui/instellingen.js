/**
 * instellingen.js — beheer, koppeling en back-up.
 */

import { store, bewaarInstellingen, wisAlles, herstelUitBackup, nogNietGesynct, vergeetSync } from '../core/store.js';
import { synchroniseer, testVerbinding, geldigeSheetUrl, syncState, STATUS_TEKST, bewaarSheetInstellingen } from '../core/sync.js';
import { naarPlat, KOLOMMEN } from '../core/model.js';
import { esc, attr, isIOS, isStandalone } from '../core/util.js';
import { toast, infoKnop, bevestig, toonFout } from './components.js';

export const setState = { installPrompt: null };

let concept = null;

export function render(herteken) {
  if (!concept) {
    concept = {
      domeinen: store.instellingen.kompasDomeinen.slice(),
      url: store.instellingen.sheetUrl,
      geheim: store.instellingen.sheetGeheim,
    };
  }
  window.__set = acties(herteken);

  const wacht = nogNietGesynct().length;
  const gekoppeld = geldigeSheetUrl(store.instellingen.sheetUrl);

  return `
    ${blokInstalleren()}
    ${blokKompas()}
    ${blokSync(wacht, gekoppeld)}
    ${blokBackup()}
    ${blokData()}
    <p class="small muted" style="margin:22px 0 8px;line-height:1.6">
      MindTrace is een hulpmiddel voor persoonlijke reflectie, gebaseerd op cognitieve gedragstherapie,
      schematherapie en ACT. Het stelt geen diagnose en vervangt geen behandeling of begeleiding.
    </p>`;
}

/* ---------------------------------------------------------- INSTALLEREN */

function blokInstalleren() {
  if (isStandalone()) return '';

  if (isIOS()) {
    return `<div class="card" style="border-color:var(--accent);background:var(--surface-2)">
      <h3>Zet MindTrace op je beginscherm</h3>
      <p class="note">Op iPhone en iPad kan een website zichzelf niet installeren — dat gaat via Safari:</p>
      <ol class="small" style="margin:0;padding-left:18px;color:var(--text-2);line-height:1.9">
        <li>Open deze pagina in <b>Safari</b> (niet in een andere browser)</li>
        <li>Tik op het deelicoon onderaan</li>
        <li>Kies <b>Zet op beginscherm</b></li>
      </ol>
      <p class="small muted" style="margin:12px 0 0">
        Daarna opent MindTrace zonder browserbalk, werkt hij offline, en blijft je data beter bewaard.
      </p>
    </div>`;
  }

  if (setState.installPrompt) {
    return `<div class="card" style="border-color:var(--accent)">
      <h3>Installeer als app</h3>
      <p class="note">Zet MindTrace op je startscherm — opent zonder browserbalk.</p>
      <button class="btn btn-primary" type="button" onclick="window.__set.installeer()">Installeren</button>
    </div>`;
  }
  return '';
}

/* -------------------------------------------------------------- KOMPAS */

function blokKompas() {
  return `<div class="section-title">Je levenskompas</div>
    <div class="card">
      <p class="note">De zes gebieden die je bij elke kompasmeting scoort. Kies wat voor jou telt.</p>
      ${concept.domeinen.map((d, i) => `
        <input type="text" maxlength="60" value="${attr(d)}" style="margin-bottom:8px"
          oninput="window.__set.domein(${i}, this.value)" aria-label="Levensgebied ${i + 1}">`).join('')}
      <button class="btn btn-quiet" type="button" onclick="window.__set.bewaarDomeinen()">Opslaan</button>
    </div>`;
}

/* ---------------------------------------------------------------- SYNC */

function blokSync(wacht, gekoppeld) {
  const l = syncState.laatste;
  return `<div class="section-title">Google Sheets</div>
    <div class="card">
      <p class="note">
        Elke invoer gaat automatisch naar één Sheet, chronologisch op het moment van de gebeurtenis.
        Wat niet verstuurd kon worden blijft in de wachtrij staan en gaat vanzelf alsnog mee.
      </p>

      <div class="field">
        <label>Web App-URL${infoKnop('Web App-URL', 'Het adres dat je krijgt na het publiceren van het Apps Script. Het eindigt altijd op /exec. Alleen adressen van script.google.com worden geaccepteerd.')}</label>
        <input type="url" inputmode="url" class="mono" placeholder="https://script.google.com/…/exec"
          value="${attr(concept.url)}" oninput="window.__set.url(this.value)">
      </div>

      <div class="field">
        <label>Gedeeld geheim${infoKnop('Gedeeld geheim', 'Een wachtwoord dat je zelf verzint en op twee plekken invult: hier en boven in het Apps Script. Zonder dat woord weigert het script gegevens. Zo kan niemand anders die je URL kent naar je Sheet schrijven. Het blijft alleen op dit toestel staan.')}</label>
        <input type="password" class="mono" placeholder="zelfverzonnen wachtwoord" autocomplete="off"
          value="${attr(concept.geheim)}" oninput="window.__set.geheim(this.value)">
      </div>

      <div class="btn-row" style="margin-bottom:12px">
        <button class="btn btn-quiet" type="button" onclick="window.__set.bewaarSync()">Opslaan</button>
        <button class="btn btn-ghost" type="button" onclick="window.__set.test()">Test</button>
      </div>

      <label style="display:flex;align-items:center;gap:10px;font-size:14px;margin-bottom:12px;cursor:pointer">
        <input type="checkbox" ${store.instellingen.autoSync ? 'checked' : ''}
          onchange="window.__set.autoSync(this.checked)" style="width:20px;height:20px;accent-color:var(--accent)">
        Automatisch synchroniseren
      </label>

      <div class="small muted mono">
        <div>Wachtrij: ${wacht} invoer${wacht === 1 ? '' : 'en'}${syncState.bezig ? ' — bezig…' : ''}</div>
        ${l ? `<div>Laatste poging ${esc(l.tijd)}: ${esc(STATUS_TEKST[l.status] || l.status)}</div>` : ''}
      </div>

      ${gekoppeld ? `<div class="btn-row" style="margin-top:12px">
        <button class="btn btn-ghost" type="button" onclick="window.__set.nu()">
          ${wacht ? `Nu ${wacht} versturen` : 'Nu synchroniseren'}</button>
        <button class="btn btn-ghost" type="button" onclick="window.__set.opnieuw()">Alles opnieuw</button>
      </div>` : ''}
    </div>`;
}

/* -------------------------------------------------------------- BACKUP */

function blokBackup() {
  const bescherm = store.opslagBeschermd === true ? 'actief'
    : store.opslagBeschermd === false ? 'niet toegekend' : 'onbekend';
  const waarschuw = store.opslagBeschermd !== true;

  return `<div class="section-title">Back-up</div>
    <div class="card">
      <p class="note">${store.entries.length} invoer${store.entries.length === 1 ? '' : 'en'} op dit toestel.</p>
      <button class="btn btn-quiet" type="button" style="margin-bottom:9px" onclick="window.__set.json()">Back-up downloaden (JSON)</button>
      <button class="btn btn-quiet" type="button" style="margin-bottom:9px" onclick="window.__set.csv()">Exporteren als CSV</button>
      <button class="btn btn-ghost" type="button" onclick="window.__set.kiesBestand()">Herstellen uit back-up</button>
      <input type="file" id="herstel-bestand" accept="application/json,.json" style="display:none"
        onchange="window.__set.herstel(event)">
      <p class="small ${waarschuw ? '' : 'muted'}" style="margin:12px 0 0;${waarschuw ? 'color:var(--fam-bedreiging)' : ''}">
        Opslagbescherming: ${esc(bescherm)}.
        ${waarschuw ? 'Maak regelmatig een back-up — je toestel mag deze gegevens opruimen bij ruimtegebrek.' : ''}
      </p>
      ${!store.opslagWerkt ? `<p class="small" style="color:var(--danger);margin:8px 0 0">
        Let op: opslag werkt niet in deze modus. Gegevens blijven alleen in het geheugen tot je de app sluit.
        Zet privénavigatie uit of installeer de app.</p>` : ''}
    </div>`;
}

/* ---------------------------------------------------------------- DATA */

function blokData() {
  return `<div class="section-title">Data</div>
    <div class="card">
      <button class="btn btn-danger" type="button" onclick="window.__set.wisAlles()">Alle gegevens wissen</button>
    </div>`;
}

/* -------------------------------------------------------------- ACTIES */

function download(inhoud, naam, type) {
  try {
    const blob = new Blob([inhoud], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = naam;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch (e) { toonFout('Downloaden mislukt: ' + e.message); }
}

/** CSV met bescherming tegen formule-injectie. */
function naarCSV(entries) {
  const veilig = v => {
    let s = String(v === null || v === undefined ? '' : v);
    if (/^[=+@\t\r]/.test(s) || (/^-/.test(s) && !/^-?\d+([.,]\d+)?$/.test(s))) s = "'" + s;
    return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const rijen = entries.map(e => {
    const plat = naarPlat(e);
    return KOLOMMEN.map(k => veilig(plat[k])).join(',');
  });
  return [KOLOMMEN.join(','), ...rijen].join('\n');
}

function acties(herteken) {
  return {
    domein(i, v) { concept.domeinen[i] = v; },

    bewaarDomeinen() {
      store.instellingen.kompasDomeinen = concept.domeinen.map((v, i) =>
        (v && v.trim()) ? v.trim().slice(0, 60) : store.instellingen.kompasDomeinen[i]);
      concept.domeinen = store.instellingen.kompasDomeinen.slice();
      bewaarInstellingen();
      toast('Levensgebieden bijgewerkt', 'ok');
      herteken();
    },

    url(v) { concept.url = v; },
    geheim(v) { concept.geheim = v; },

    bewaarSync() {
      const u = concept.url.trim();
      if (u && !geldigeSheetUrl(u)) {
        toast('Geen geldige Apps Script-URL (moet eindigen op /exec)', 'err');
        return;
      }
      bewaarSheetInstellingen(u, concept.geheim);
      toast('Koppeling opgeslagen', 'ok');
      herteken();
      window.__naSync && window.__naSync();
    },

    autoSync(aan) {
      store.instellingen.autoSync = !!aan;
      bewaarInstellingen();
      herteken();
      if (aan) window.__naSync && window.__naSync();
    },

    async test() {
      const u = concept.url.trim();
      if (u && !geldigeSheetUrl(u)) { toast('Geen geldige Apps Script-URL', 'err'); return; }
      bewaarSheetInstellingen(u, concept.geheim);
      toast('Verbinding testen…');
      const status = await testVerbinding();
      syncState.laatste = { tijd: new Date().toTimeString().slice(0, 5), status, aantal: 0 };
      toast(STATUS_TEKST[status] || status, status === 'bevestigd' ? 'ok' : 'err');
      herteken();
    },

    async nu() {
      toast('Synchroniseren…');
      const r = await synchroniseer({ opWijziging: herteken });
      toast(r.aantal ? `${r.aantal} invoer(en) verstuurd` : (STATUS_TEKST[r.status] || r.status),
        r.status === 'bevestigd' || r.status === 'leeg' ? 'ok' : 'err');
      herteken();
    },

    async opnieuw() {
      if (!bevestig('Alles opnieuw versturen?\n\nHet Apps Script herkent dubbele regels aan het id, dus je Sheet krijgt geen duplicaten.')) return;
      vergeetSync();
      herteken();
      await this.nu();
    },

    json() {
      if (!store.entries.length) { toast('Geen gegevens om te exporteren'); return; }
      download(JSON.stringify(store.entries, null, 2),
        `mindtrace-backup-${new Date().toLocaleDateString('sv-SE')}.json`, 'application/json');
      toast('Back-up gedownload', 'ok');
    },

    csv() {
      if (!store.entries.length) { toast('Geen gegevens om te exporteren'); return; }
      download(naarCSV(store.entries),
        `mindtrace-export-${new Date().toLocaleDateString('sv-SE')}.csv`, 'text/csv');
      toast('CSV gedownload', 'ok');
    },

    kiesBestand() {
      const el = document.getElementById('herstel-bestand');
      if (el) el.click();
    },

    herstel(ev) {
      const bestand = ev.target.files && ev.target.files[0];
      if (!bestand) return;
      const lezer = new FileReader();
      lezer.onload = () => {
        try {
          const data = JSON.parse(lezer.result);
          if (!Array.isArray(data)) throw new Error('Dit bestand bevat geen lijst met invoeren');
          const r = herstelUitBackup(data);
          toast(r.toegevoegd ? `${r.toegevoegd} invoer(en) hersteld` : 'Geen nieuwe invoeren gevonden', 'ok');
          herteken();
          window.__naSync && window.__naSync();
        } catch (e) {
          toonFout('Herstellen mislukt: ' + e.message);
        }
        ev.target.value = '';
      };
      lezer.onerror = () => { toonFout('Bestand kon niet gelezen worden'); ev.target.value = ''; };
      lezer.readAsText(bestand);
    },

    wisAlles() {
      if (!bevestig('Alle gegevens op dit toestel wissen?\n\nJe Google Sheet en gedownloade back-ups blijven bestaan.')) return;
      if (!bevestig('Zeker weten? Maak eerst een back-up als je twijfelt.')) return;
      wisAlles();
      toast('Alles gewist');
      herteken();
    },

    installeer() {
      const p = setState.installPrompt;
      if (!p) return;
      p.prompt();
      p.userChoice.then(() => { setState.installPrompt = null; herteken(); }).catch(() => {});
    },
  };
}

export function resetConcept() { concept = null; }
