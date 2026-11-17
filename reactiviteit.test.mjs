// Vereist playwright: npm i -D playwright && npx playwright install chromium
let pw;
try { pw = (await import('playwright')).default; }
catch (e) { console.log('playwright niet geinstalleerd -- deze test wordt overgeslagen'); process.exit(0); }
const { chromium } = pw;
import http from 'http'; import fs from 'fs'; import path from 'path';
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const root=process.cwd();
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/index.html';
  const f=path.join(root,p);
  if(!f.startsWith(root)||!fs.existsSync(f)){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});
  fs.createReadStream(f).pipe(res);
});
await new Promise(r=>server.listen(8091,r));
const browser=await chromium.launch();
const page=await (await browser.newContext({viewport:{width:412,height:915}})).newPage();
const fouten=[];
page.on('pageerror',e=>fouten.push(e.message));
page.on('console',m=>{if(m.type()==='error')fouten.push(m.text());});
let pass=0, fail=0;
const t=(n,c,x)=>{ if(c){pass++;console.log('  PASS  '+n);} else {fail++;console.log('  FAIL  '+n+(x!==undefined?' -> '+x:''));} };
const sluitBlad = async () => { await page.evaluate(()=>window.__sluitSheet()); await page.waitForTimeout(150); };

await page.goto('http://localhost:8091/index.html',{waitUntil:'networkidle'});
await page.waitForTimeout(400);

console.log('=== Bug-fix: schuifje verschijnt vanzelf na typen (zonder andere interactie) ===');
await page.evaluate(()=>window.__qlog('gedachte'));
await page.waitForTimeout(300);
const t1 = await page.$('#ta_cognitie_alternatief');
await t1.focus();
await page.keyboard.type('Ik maakte één fout in één overleg', { delay: 5 });
t('schuifje NIET meteen zichtbaar (debounce nog bezig)', !(await page.evaluate(()=>!!document.getElementById('sl_gelna'))));
await page.waitForTimeout(500);
t('schuifje verschijnt vanzelf, zonder andere klik', await page.evaluate(()=>!!document.getElementById('sl_gelna')));
await sluitBlad();

console.log('=== Cursor en focus blijven behouden tijdens/na de reveal ===');
await page.evaluate(()=>window.__qlog('gedachte'));
await page.waitForTimeout(300);
const t2 = await page.$('#ta_cognitie_alternatief');
await t2.focus();
await page.keyboard.type('Ik maakte een fout', { delay: 5 });
await page.waitForTimeout(500); // laat het schuifje verschijnen
await page.evaluate(()=>{
  const el = document.getElementById('ta_cognitie_alternatief');
  el.setSelectionRange(3, 3); // cursor net na "Ik "
});
await page.keyboard.type('ECHT ', { delay: 5 }); // invoegen op de cursor
await page.waitForTimeout(500);
t('focus blijft op het veld tijdens de hele cyclus', await page.evaluate(()=>document.activeElement && document.activeElement.id)==='ta_cognitie_alternatief');
const eindtekst = await page.evaluate(()=>document.getElementById('ta_cognitie_alternatief').value);
t('tekst correct ingevoegd op de cursorpositie', eindtekst==='Ik ECHT maakte een fout', eindtekst);
await sluitBlad();

console.log('=== Continu doortypen: geen jank, en het schuifje komt alsnog ===');
await page.evaluate(()=>window.__qlog('gedachte'));
await page.waitForTimeout(300);
const t3 = await page.$('#ta_cognitie_alternatief');
await t3.focus();
await page.keyboard.type('Dit is een langere zin om te controleren dat continu typen niet stottert', { delay: 12 });
await page.waitForTimeout(600);
t('volledige zin correct aangekomen', await page.evaluate(()=>document.getElementById('ta_cognitie_alternatief')?.value) === 'Dit is een langere zin om te controleren dat continu typen niet stottert');
t('schuifje verschijnt ook via het continu-typen pad', await page.evaluate(()=>!!document.getElementById('sl_gelna')));
await sluitBlad();

console.log('=== Opslaan werkt met de actuele tekst, ook vlak ná typen (voor de debounce afloopt) ===');
await page.evaluate(()=>window.__qlog('gedachte'));
await page.waitForTimeout(300);
const t4 = await page.$('#ta_cognitie_gedachte');
await t4.focus();
await page.keyboard.type('automatische gedachte hier', { delay: 5 });
// GEEN wachttijd — meteen opslaan, vóór de 350ms debounce afloopt
await page.evaluate(()=>window.__q.bewaar());
await page.waitForTimeout(200);
const laatste = await page.evaluate(async () => {
  const Store = await import('/src/core/store.js');
  const e = Store.store.entries[Store.store.entries.length-1];
  return e ? e.cognitie : null;
});
t('opslaan pakt de actuele tekst, ook zonder te wachten', laatste && laatste.gedachte==='automatische gedachte hier', JSON.stringify(laatste));

console.log('=== Bescherming tegen een sessie die een verse sessie overschrijft ===');
// Simuleer het randgeval rechtstreeks: twee keer open() aanroepen zonder ertussen te sluiten.
await page.evaluate(async () => {
  window.__qlog('gedachte');
  window.__qlog('emotie'); // opent een tweede blad zonder het eerste netjes te sluiten
});
await page.waitForTimeout(300);
const werktNogSteeds = await page.evaluate(() => {
  try { window.__q.kies('emotie.primair', 'schaamte'); return true; }
  catch (e) { return 'FOUT: ' + e.message; }
});
t('tweede sessie blijft werkbaar na een dubbele open()', werktNogSteeds === true, werktNogSteeds);
await sluitBlad();

console.log('=== Andere tekstvelden: nergens kapot ===');
await page.evaluate(()=>window.__qlog('moment'));
await page.waitForTimeout(300);
const situatieVeld = await page.$('#ta_situatie_tekst');
t('situatieveld heeft stabiel id', !!situatieVeld);
await situatieVeld.focus();
await page.keyboard.type('Testtekst', { delay: 5 });
await page.waitForTimeout(500);
t('situatieveld werkt normaal', await page.evaluate(()=>document.getElementById('ta_situatie_tekst').value)==='Testtekst');
await sluitBlad();

console.log('\nJS-FOUTEN TIJDENS DE HELE TEST: ' + (fouten.length ? JSON.stringify(fouten.slice(0,6)) : 'geen'));
console.log('=== RESULTAAT: '+pass+' geslaagd, '+fail+' gefaald ===');
await browser.close(); server.close();
if (fail || fouten.length) process.exitCode = 1;
