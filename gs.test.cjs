// Deze test leest google-apps-script.gs. Dat bestand staat bewust NIET in de
// GitHub-repository (het hoort in Google) — in dat geval slaan we netjes over.
const _fs = require('fs');
if (!_fs.existsSync('./google-apps-script.gs')) {
  console.log('google-apps-script.gs niet aanwezig (staat bewust niet in de repo) — test overgeslagen');
  process.exit(0);
}

let grid = [];
function maakSheet() {
  return {
    getLastRow: () => grid.length,
    getLastColumn: () => grid.length ? grid[0].length : 0,
    appendRow: r => grid.push(r.slice()),
    setFrozenRows: () => {},
    getRange: (row, col, nRows, nCols) => ({
      setFontWeight() { return this; },
      getValues: () => grid.slice(row-1, row-1+nRows).map(r => r.slice(col-1, col-1+nCols)),
      setValues(rows) {
        rows.forEach((r,i) => {
          const ri = row-1+i;
          if (!grid[ri]) grid[ri] = [];
          r.forEach((v,j) => { grid[ri][col-1+j] = v; });
        });
        return this;
      },
      sort(spec) {
        const c = spec.column - 1;
        const blok = grid.slice(row-1, row-1+nRows);
        blok.sort((a,b) => String(a[c]) < String(b[c]) ? -1 : String(a[c]) > String(b[c]) ? 1 : 0);
        blok.forEach((r,i) => { grid[row-1+i] = r; });
        return this;
      },
    }),
  };
}
global.SpreadsheetApp = { getActiveSpreadsheet: () => ({ getActiveSheet: maakSheet }) };
global.LockService = { getScriptLock: () => ({ waitLock(){}, releaseLock(){} }) };
global.ContentService = { MimeType:{JSON:'json'}, createTextOutput: t => ({ setMimeType: () => ({ _t:t }) }) };

eval(require('fs').readFileSync('./google-apps-script.gs','utf8'));
GEDEELD_GEHEIM = 'juistgeheim';

let pass=0, fail=0;
const t=(n,c,x)=>{ if(c){pass++;console.log('  PASS  '+n);} else {fail++;console.log('  FAIL  '+n+(x!==undefined?' -> '+x:''));} };
const post = p => JSON.parse(doPost({ postData:{ contents: JSON.stringify(p) } })._t);
const kol = naam => KOLOMMEN.indexOf(naam);

console.log('=== Authenticatie via gedeeld geheim ===');
t('zonder geheim geweigerd', post({entries:[{id:'a'}]}).status==='error');
t('fout geheim geweigerd', post({geheim:'fout', entries:[{id:'a'}]}).status==='error');
t('geen rijen weggeschreven na weigering', grid.length===0, grid.length);
t('juist geheim geaccepteerd', post({geheim:'juistgeheim', ping:true}).status==='ok');
t('geheim van andere lengte geweigerd', post({geheim:'juistgeheimXL', entries:[{id:'a'}]}).status==='error');

console.log('=== Schrijven en kopregel ===');
let r = post({geheim:'juistgeheim', entries:[
  {id:'e1', kind:'moment', gebeurtenis_iso:'2026-08-03T10:00:00.000Z', emotie_intensiteit:'8', situatie_tekst:'gewone tekst'},
]});
t('rij toegevoegd', r.toegevoegd===1, JSON.stringify(r));
t('kopregel geschreven', grid[0][0]==='id' && grid[0].length===KOLOMMEN.length);
t('intensiteit als getal', grid[1][kol('emotie_intensiteit')]===8, typeof grid[1][kol('emotie_intensiteit')]);
t('tekst ongewijzigd', grid[1][kol('situatie_tekst')]==='gewone tekst');

console.log('=== Deduplicatie ===');
r = post({geheim:'juistgeheim', entries:[{id:'e1', gebeurtenis_iso:'2026-08-03T10:00:00.000Z'}]});
t('duplicaat overgeslagen', r.toegevoegd===0 && r.overgeslagen===1);
t('geen extra rij', grid.length===2);

console.log('=== Chronologisch sorteren ===');
post({geheim:'juistgeheim', entries:[
  {id:'e3', gebeurtenis_iso:'2026-08-05T10:00:00.000Z'},
  {id:'e2', gebeurtenis_iso:'2026-08-01T10:00:00.000Z'},
]});
const volgorde = grid.slice(1).map(r2 => r2[kol('id')]);
t('gesorteerd op gebeurtenismoment', volgorde.join()==='e2,e1,e3', volgorde.join());

// Achteraf gelogd moment belandt op de juiste plek
post({geheim:'juistgeheim', entries:[{id:'e0', gebeurtenis_iso:'2026-07-20T08:00:00.000Z'}]});
t('achteraf gelogd komt vooraan', grid[1][kol('id')]==='e0', grid.slice(1).map(r2=>r2[kol('id')]).join());

console.log('=== Formule-injectie ===');
post({geheim:'juistgeheim', entries:[
  {id:'f1', gebeurtenis_iso:'2026-08-06T10:00:00.000Z', situatie_tekst:'=HYPERLINK("http://kwaad","klik")'},
  {id:'f2', gebeurtenis_iso:'2026-08-07T10:00:00.000Z', situatie_tekst:'+31612345678'},
  {id:'f3', gebeurtenis_iso:'2026-08-08T10:00:00.000Z', situatie_tekst:'@iemand'},
  {id:'f4', gebeurtenis_iso:'2026-08-09T10:00:00.000Z', situatie_tekst:'-12'},
]});
const vind = id => grid.find(r2 => r2[kol('id')]===id)[kol('situatie_tekst')];
t('=formule krijgt apostrof', vind('f1').charAt(0)==="'", vind('f1'));
t('+ krijgt apostrof', vind('f2').charAt(0)==="'");
t('@ krijgt apostrof', vind('f3').charAt(0)==="'");
t('-12 blijft ongemoeid', vind('f4')==='-12', vind('f4'));

console.log('=== Robuustheid ===');
t('kapotte JSON', JSON.parse(doPost({postData:{contents:'{{{'}})._t).status==='error');
t('lege aanvraag', JSON.parse(doPost({})._t).status==='error');
t('te grote payload', JSON.parse(doPost({postData:{contents:'x'.repeat(600000)}})._t).status==='error');
const veel=[]; for(let i=0;i<201;i++) veel.push({id:'m'+i});
t('meer dan 200 rijen geweigerd', post({geheim:'juistgeheim', entries:veel}).status==='error');
r = post({geheim:'juistgeheim', entries:[{geenId:true}, {id:'y'.repeat(200)}, null]});
t('ongeldige rijen overgeslagen', r.toegevoegd===0 && r.overgeslagen===3, JSON.stringify(r));
t('controletekens gestript', (() => {
  post({geheim:'juistgeheim', entries:[{id:'ct', gebeurtenis_iso:'2026-08-10T10:00:00.000Z', situatie_tekst:'a\u0000b\u0007c\nd'}]});
  return vind('ct')==='abc\nd';
})(), vind('ct'));
t('lange cel afgekapt', (() => {
  post({geheim:'juistgeheim', entries:[{id:'lang', gebeurtenis_iso:'2026-08-11T10:00:00.000Z', situatie_tekst:'x'.repeat(9000)}]});
  return vind('lang').length===5000;
})());

console.log('=== Uitbreidbare kopregel ===');
grid = [['id','gebeurtenis_iso','situatie_tekst']];   // oud, smaller blad
r = post({geheim:'juistgeheim', entries:[{id:'oud1', gebeurtenis_iso:'2026-08-01T10:00:00.000Z', situatie_tekst:'past', emotie_primair:'angst'}]});
t('ontbrekende kolommen toegevoegd', grid[0].length===KOLOMMEN.length, grid[0].length);
t('bestaande kolomvolgorde behouden', grid[0][0]==='id' && grid[0][1]==='gebeurtenis_iso' && grid[0][2]==='situatie_tekst');
t('waarde in nieuwe kolom geland', grid[1][grid[0].indexOf('emotie_primair')]==='angst');

console.log('=== doGet ===');
t('leefcheck', JSON.parse(doGet()._t).status==='ok');

console.log('\n=== RESULTAAT: '+pass+' geslaagd, '+fail+' gefaald ===');
if (fail) process.exitCode=1;
