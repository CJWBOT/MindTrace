import { JSDOM } from '/home/claude/kompas-v2/node_modules/jsdom/lib/api.js';
import fs from 'fs';

const html = fs.readFileSync('/home/claude/kompas-v2/index.html','utf8');
const dom = new JSDOM(html, { url:'https://voorbeeld.github.io/kompas/', pretendToBeVisual:true, runScripts:'outside-only' });
const { window } = dom;

// Browser-API's die jsdom mist
const opslag = new Map();
const stub = { getItem:k=>opslag.has(k)?opslag.get(k):null, setItem:(k,v)=>opslag.set(k,String(v)), removeItem:k=>opslag.delete(k), clear:()=>opslag.clear() };
Object.defineProperty(window, 'localStorage', { value: stub, configurable: true });
Object.defineProperty(window.navigator, 'storage', { value: { persist: async()=>true }, configurable: true });
const def = (obj, naam, waarde) => Object.defineProperty(obj, naam, { value: waarde, configurable: true, writable: true });
def(window, 'matchMedia', () => ({ matches:false, addEventListener(){}, removeEventListener(){} }));
def(window, 'crypto', { randomUUID: () => 'id-'+Math.random().toString(36).slice(2,12) });
def(window, 'confirm', () => true);
def(window, 'fetch', async () => ({ ok:true, json: async()=>({status:'ok', toegevoegd:1}) }));
def(window, 'scrollTo', () => {});
def(window.URL, 'createObjectURL', () => 'blob:x');
def(window.URL, 'revokeObjectURL', () => {});

for (const naam of ['window','document','navigator','location','localStorage','crypto','fetch',
                    'Blob','URL','FileReader','confirm','matchMedia','Element','HTMLElement','history',
                    ]) {
  const waarde = naam === 'window' ? window : window[naam];
  Object.defineProperty(globalThis, naam, { value: waarde, configurable: true, writable: true });
}

let pass=0, fail=0;
const t=(n,c,x)=>{ if(c){pass++;console.log('  PASS  '+n);} else {fail++;console.log('  FAIL  '+n+(x!==undefined?' -> '+x:''));} };
const wacht = ms => new Promise(r=>setTimeout(r,ms));

console.log('=== App opstarten ===');
await import('/home/claude/kompas-v2/src/main.js');
await wacht(80);

t('topbar toont MindTrace', document.getElementById('topbar').innerHTML.includes('MindTrace'));
t('tabbar heeft 4 tabs', document.querySelectorAll('#tabbar button').length===4);
t('scherm gevuld', document.getElementById('scherm').innerHTML.length>200);
t('geen foutbalk bij start', !document.getElementById('errbar'));
t('dagcheck-in aangeboden', document.getElementById('scherm').innerHTML.includes('Dagcheck-in'));
t('alle 7 QLogs zichtbaar', (document.getElementById('scherm').innerHTML.match(/window\.__qlog\(/g)||[]).length===7);

console.log('=== Tabs wisselen ===');
for (const tab of ['analyse','logboek','instel','vandaag']) {
  window.__tab(tab);
  await wacht(20);
  t(`tab ${tab} rendert zonder fout`, document.getElementById('scherm').innerHTML.length>50 && !document.getElementById('errbar'),
    document.getElementById('errbar')?document.getElementById('errbar').textContent:'');
}

console.log('=== Dagcheck-in doorlopen ===');
const Flow = await import('/home/claude/kompas-v2/src/ui/flow.js');
const Store = await import('/home/claude/kompas-v2/src/core/store.js');
window.__startFlow();
await wacht(20);
t('flow gestart', document.getElementById('scherm').innerHTML.includes('Check-in'));
t('vier context-sliders', (document.getElementById('scherm').innerHTML.match(/type="range"/g)||[]).length>=4);
t('datum-tijdpicker aanwezig', document.getElementById('scherm').innerHTML.includes('datetime-local'));

window.__flow.ctx('slaap', 3); window.__flow.ctx('energie', 4);
window.__flow.ctx('spanning', 8); window.__flow.ctx('stemming', 3);
window.__flow.volgende(); await wacht(20);
t('stap 2 is kompas', document.getElementById('scherm').innerHTML.includes('levenskompas') || Flow.flowState.stap===2);
window.__flow.volgende(); await wacht(20);
window.__flow.pos('gezond_gekozen'); await wacht(20);
window.__flow.posTekst('Toch het gesprek aangegaan');
window.__flow.afronden(); await wacht(30);
t('check-in opgeslagen', Store.store.entries.length===1, Store.store.entries.length);
t('context bewaard', Store.store.entries[0].context.spanning===8);
t('positief bewaard', Store.store.entries[0].positief.type==='gezond_gekozen');
t('kompas bewaard', !!Store.store.entries[0].kompas);
t('afrondscherm getoond', document.getElementById('scherm').innerHTML.includes('genoteerd'));
window.__flow.stop(); await wacht(150);
t('check-in vandaag herkend', document.getElementById('scherm').innerHTML.includes('Check-in gedaan'));

console.log('=== QLog: volledig moeilijk moment ===');
window.__qlog('moment'); await wacht(20);
t('onderblad geopend', !!document.getElementById('sheet-root'));
t('stap 1 van 6', document.getElementById('sheet-body').innerHTML.includes('Stap 1 van 6'));
window.__q.set('situatie.tekst','Kritiek gekregen in overleg');
window.__q.kies('situatie.trigger','afwijzing'); await wacht(10);
t('trigger gekozen', document.getElementById('sheet-body').innerHTML.includes('aria-pressed="true"'));
window.__q.verder(); await wacht(10);
t('stap 2 toont gesuggereerde emoties', document.getElementById('sheet-body').innerHTML.includes('Schaamte'));
window.__q.kies('emotie.primair','schaamte'); await wacht(10);
window.__q.set('emotie.intensiteit', 8);
window.__q.wissel('emotie.lichaam','borst'); await wacht(10);
window.__q.wissel('emotie.lichaam','keel'); await wacht(10);
window.__q.verder(); await wacht(10);
window.__q.set('cognitie.gedachte','Ik kan er niets van');
window.__q.set('cognitie.geloofwaardigheid', 85);
window.__q.wissel('cognitie.denkfouten','labelen'); await wacht(10);
window.__q.set('cognitie.alternatief','Ik maakte één fout in één overleg');
window.__q.set('cognitie.geloofwaardigheidNa', 40);
window.__q.verder(); await wacht(10);
t('stap 4 toont gesuggereerde schemas', document.getElementById('sheet-body').innerHTML.includes('Tekortschieten'));
window.__q.kies('schemawerk.schema','tekortschieten'); await wacht(10);
window.__q.kies('schemawerk.modus','straffende_ouder'); await wacht(10);
window.__q.kies('schemawerk.kernbehoefte','gehechtheid'); await wacht(10);
window.__q.verder(); await wacht(10);
window.__q.set('act.fusie', 9); window.__q.set('act.zelfcompassie', 2);
window.__q.verder(); await wacht(10);
window.__q.set('gedrag.tekst','Me teruggetrokken');
window.__q.kies('gedrag.functie','wegduwen'); await wacht(10);
window.__q.kies('gedrag.termijn','kort'); await wacht(10);
window.__q.bewaar(); await wacht(150);

t('moment opgeslagen', Store.store.entries.length===2, Store.store.entries.length);
const m = Store.store.entries.find(e=>e.kind==='moment');
t('situatie compleet', m.situatie.trigger==='afwijzing' && m.situatie.tekst.length>5);
t('emotie compleet', m.emotie.primair==='schaamte' && m.emotie.intensiteit===8 && m.emotie.lichaam.length===2);
t('cognitie compleet', m.cognitie.geloofwaardigheid===85 && m.cognitie.geloofwaardigheidNa===40 && m.cognitie.denkfouten[0]==='labelen');
t('schemawerk compleet', m.schemawerk.schema==='tekortschieten' && m.schemawerk.modus==='straffende_ouder');
t('act compleet', m.act.fusie===9 && m.act.zelfcompassie===2);
t('gedrag compleet', m.gedrag.functie==='wegduwen' && m.gedrag.termijn==='kort');
t('blad gesloten na opslaan', !document.getElementById('sheet-root'));

console.log('=== Alle QLog-soorten openen ===');
const QLog = await import('/home/claude/kompas-v2/src/ui/qlog.js');
for (const q of QLog.QLOGS) {
  window.__qlog(q.id); await wacht(15);
  const ok = !!document.getElementById('sheet-body') && document.getElementById('sheet-body').innerHTML.length>100;
  t(`qlog '${q.id}' rendert`, ok);
  const C = await import('/home/claude/kompas-v2/src/ui/components.js');
  C.dichtSheet(); await wacht(120);
}

console.log('=== Tooltips ===');
window.__qlog('patroon'); await wacht(15);
const infoKnoppen = document.querySelectorAll('#sheet-body .info').length;
t('info-knoppen aanwezig bij psychologische termen', infoKnoppen>10, infoKnoppen);
window.__tip(encodeURIComponent('Schema'), encodeURIComponent('Een diepgeworteld thema.'));
await wacht(15);
t('tooltip opent', !!document.querySelector('.tip-backdrop'));
t('tooltip toont uitleg', document.querySelector('.tip').textContent.includes('diepgeworteld'));
document.querySelector('.tip button').click(); await wacht(150);
t('tooltip sluit', !document.querySelector('.tip-backdrop'));
const C2 = await import('/home/claude/kompas-v2/src/ui/components.js');
C2.sluitSheet();

console.log('=== Dashboard met data ===');
window.__tab('analyse'); await wacht(30);
const dash = document.getElementById('scherm').innerHTML;
t('dashboard rendert', dash.length>500);
t('toont terughoudendheid bij weinig data', dash.includes('Nog niet genoeg gegevens') || dash.includes('Wat opvalt'));
t('kompasradar getekend', dash.includes('<svg'));
t('geen fout in dashboard', !document.getElementById('errbar'));
for (const p of ['7','30','alles']) {
  window.__dash.periode(p); await wacht(20);
  t(`periode ${p} rendert`, document.getElementById('scherm').innerHTML.length>300 && !document.getElementById('errbar'));
}

console.log('=== Logboek ===');
window.__tab('logboek'); await wacht(20);
t('logboek toont invoeren', document.querySelectorAll('.entry').length===2, document.querySelectorAll('.entry').length);
const eersteId = Store.store.entries[0].id;
window.__log.klap(eersteId); await wacht(20);
t('detail klapt open', document.querySelector('.detail')!==null);
t('detail toont waarden', document.querySelector('.detail').textContent.length>20);

console.log('=== Instellingen en sync ===');
window.__tab('instel'); await wacht(20);
const inst = document.getElementById('scherm').innerHTML;
t('instellingen rendert', inst.includes('Google Sheets'));
t('gedeeld geheim aanwezig', inst.includes('Gedeeld geheim'));
t('back-upknoppen aanwezig', inst.includes('Back-up downloaden'));

const Sync = await import('/home/claude/kompas-v2/src/core/sync.js');
t('geldige URL geaccepteerd', Sync.geldigeSheetUrl('https://script.google.com/macros/s/AKfycbx123-_/exec'));
t('ander domein geweigerd', !Sync.geldigeSheetUrl('https://evil.com/macros/s/x/exec'));
t('subdomein-truc geweigerd', !Sync.geldigeSheetUrl('https://script.google.com.evil.com/macros/s/x/exec'));

window.__set.url('https://script.google.com/macros/s/AKfycbTEST/exec');
window.__set.geheim('mijngeheim');
window.__set.bewaarSync(); await wacht(20);
t('sheet-instellingen bewaard', Store.store.instellingen.sheetUrl.endsWith('/exec'));
t('geheim bewaard', Store.store.instellingen.sheetGeheim==='mijngeheim');

const r = await Sync.synchroniseer({});
t('sync bevestigd', r.status==='bevestigd', JSON.stringify(r));
t('alles gemarkeerd als verzonden', Store.nogNietGesynct().length===0);

// Nu een server die weigert
globalThis.fetch = window.fetch = async () => ({ ok:true, json: async()=>{ throw new Error('inlogpagina'); } });
Store.vergeetSync();
const r2 = await Sync.synchroniseer({});
t('geweigerd antwoord herkend', r2.status==='geweigerd', r2.status);
t('niets gemarkeerd bij weigering', Store.nogNietGesynct().length===2, Store.nogNietGesynct().length);

// Netwerk weg
globalThis.fetch = window.fetch = async () => { throw new TypeError('offline'); };
const r3 = await Sync.synchroniseer({});
t('netwerkfout herkend', r3.status==='onbereikbaar');
t('wachtrij intact bij netwerkfout', Store.nogNietGesynct().length===2);

console.log('=== Persistentie over herstart ===');
const bewaard = window.localStorage.getItem('mindtrace:entries');
t('entries weggeschreven', !!bewaard && JSON.parse(bewaard).length===2);
const Model = await import('/home/claude/kompas-v2/src/core/model.js');
const opnieuw = Model.migreerDataset(JSON.parse(bewaard));
t('herladen levert dezelfde invoeren', opnieuw.entries.length===2);
t('chronologisch na herladen', opnieuw.entries[0].occurredAt <= opnieuw.entries[1].occurredAt);

console.log('=== Platte export ===');
const plat = Model.naarPlat(m);
t('alle kolommen aanwezig', Object.keys(plat).length===Model.KOLOMMEN.length);
t('gebeurtenisdatum ingevuld', /^\d{4}-\d{2}-\d{2}$/.test(plat.gebeurtenis_datum));
t('denkfouten gescheiden met |', plat.denkfouten==='labelen');
t('emotie lichaam gescheiden', plat.emotie_lichaam==='borst|keel');

console.log('=== XSS-bestendigheid ===');
Store.voegToe({ kind:'gedachte', cognitie:{ gedachte:'<img src=x onerror=alert(1)>', geloofwaardigheid:50 } });
window.__tab('logboek'); await wacht(25);
const lb = document.getElementById('scherm').innerHTML;
t('script-payload geëscapet', !lb.includes('<img src=x') && lb.includes('&lt;img'), lb.includes('<img src=x')?'RAW HTML GEVONDEN':'ok');

console.log('=== Overname van oude Kompas-sleutels ===');
{
  // Simuleer een toestel met data onder de oude naam en niets onder de nieuwe.
  const StoreMod = await import('./src/core/store.js');
  const oudeData = window.localStorage.getItem('mindtrace:entries');
  window.localStorage.removeItem('mindtrace:entries');
  window.localStorage.removeItem('mindtrace:settings');
  window.localStorage.removeItem('mindtrace:synced');
  window.localStorage.setItem('kompas2:entries', oudeData);
  window.localStorage.setItem('kompas2:settings', JSON.stringify({ sheetGeheim: 'oudgeheim', autoSync: false }));
  window.localStorage.setItem('kompas2:synced', JSON.stringify(['plakid1']));
  await StoreMod.laadAlles();
  t('oude invoeren overgenomen', StoreMod.store.entries.length === JSON.parse(oudeData).length, StoreMod.store.entries.length);
  t('herbewaard onder nieuwe sleutel', !!window.localStorage.getItem('mindtrace:entries'));
  t('oude instellingen overgenomen', StoreMod.store.instellingen.sheetGeheim === 'oudgeheim' && StoreMod.store.instellingen.autoSync === false);
  t('instellingen herbewaard onder nieuwe sleutel', !!window.localStorage.getItem('mindtrace:settings'));
  t('sync-boekhouding overgenomen', StoreMod.store.syncedIds.has('plakid1'));
  t('melding over overname gezet', typeof StoreMod.store.migratieMelding === 'string' && StoreMod.store.migratieMelding.includes('overgenomen'), StoreMod.store.migratieMelding);
  // Tweede start: nieuwe sleutel bestaat nu, dus geen migratiemelding meer.
  await StoreMod.laadAlles();
  t('tweede start zonder migratiemelding', StoreMod.store.migratieMelding === null, StoreMod.store.migratieMelding);
}

console.log('\n=== RESULTAAT: '+pass+' geslaagd, '+fail+' gefaald ===');
if (fail) process.exitCode = 1;
