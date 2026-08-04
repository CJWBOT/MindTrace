// Vereist playwright: npm i -D playwright && npx playwright install chromium
let pw;
try { pw = (await import('playwright')).default; }
catch (e) { console.log('playwright niet geïnstalleerd — deze test wordt overgeslagen'); process.exit(0); }
const { chromium } = pw;
import http from 'http'; import fs from 'fs'; import path from 'path';

const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const root='/home/claude/kompas-v2';
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/index.html';
  const f=path.join(root,p);
  if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});
  fs.createReadStream(f).pipe(res);
});
await new Promise(r=>server.listen(8098,r));

const browser=await chromium.launch();
// Pixel 7-achtig: 412x915 CSS, dsf ~2.6 -> we gebruiken 2 voor 1080-brede shots
const ctx=await browser.newContext({viewport:{width:540,height:960},deviceScaleFactor:2,isMobile:true,hasTouch:true,
  userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'});
const page=await ctx.newPage();
const fouten=[]; page.on('pageerror',e=>fouten.push('PAGE: '+e.message));
page.on('console',m=>{if(m.type()==='error')fouten.push(m.text());});

await page.goto('http://localhost:8098/index.html',{waitUntil:'networkidle'});
await page.waitForTimeout(500);

// demodata
await page.evaluate(() => {
  const dag=n=>{const d=new Date();d.setDate(d.getDate()-n);return d;};
  const mk=(n,u,o)=>Object.assign({schemaVersion:2,id:'d'+n+'_'+u+'_'+Math.random().toString(36).slice(2,7),
    occurredAt:(()=>{const d=dag(n);d.setHours(u,15,0,0);return d.toISOString();})(),
    createdAt:new Date().toISOString(),context:null,situatie:null,emotie:null,cognitie:null,
    schemawerk:null,act:null,gedrag:null,positief:null,kompas:null,notitie:''},o);
  const dom=['Relaties & Familie','Werk & Prestatie','Gezondheid & Vitaliteit','Persoonlijke Groei','Vrije Tijd & Plezier','Verbondenheid & Gemeenschap'];
  const es=[];
  for(let n=13;n>=0;n--){
    es.push(mk(n,8,{kind:'checkin',context:{slaap:4+(n%5),energie:3+(n%6),spanning:8-(n%5),stemming:4+(n%4)},
      positief:n%3?null:{type:'gelukt',tekst:'Op tijd klaar met de voorbereiding'}}));
    if(n%4===0) es.push(mk(n,21,{kind:'kompas',kompas:{domeinen:dom,scores:[6,4+(n%4),5,7,3+(n%3),5]}}));
    if(n%2===0) es.push(mk(n,17,{kind:'moment',
      situatie:{tekst:'Kritiek gekregen tijdens het overleg',trigger:n%4?'afwijzing':'overprikkeling'},
      emotie:{primair:n%4?'schaamte':'irritatie',secundair:['onzekerheid'],intensiteit:6+(n%4),lichaam:['borst','keel']},
      cognitie:{gedachte:'Ik kan er niets van',geloofwaardigheid:85,denkfouten:['labelen','zwartwit'],
        alternatief:'Ik maakte één fout in één overleg',geloofwaardigheidNa:40},
      schemawerk:{schema:n%4?'tekortschieten':'hoge_eisen',modus:n%4?'straffende_ouder':'zelfsusser',kernbehoefte:'gehechtheid'},
      act:{fusie:7,vermijding:4,aanwezigheid:5,zelfcompassie:3},
      gedrag:{tekst:'Me teruggetrokken',functie:n%4?'wegduwen':'controle',termijn:'kort'}}));
    if(n%5===0) es.push(mk(n,20,{kind:'positief',positief:{type:'gezond_gekozen',tekst:'Toch het gesprek aangegaan'},
      emotie:{primair:'trots',secundair:[],intensiteit:6,lichaam:[]}}));
  }
  localStorage.setItem('mindtrace:entries',JSON.stringify(es));
});
await page.reload({waitUntil:'networkidle'}); await page.waitForTimeout(600);

let pass=0,fail=0;
const t=(n,c,x)=>{ if(c){pass++;console.log('  PASS  '+n);} else {fail++;console.log('  FAIL  '+n+(x!==undefined?' -> '+x:''));} };

console.log('=== Terugknop: onderblad ===');
await page.evaluate(()=>window.__qlog('emotie')); await page.waitForTimeout(350);
t('blad open', await page.evaluate(()=>!!document.getElementById('sheet-root')));
await page.goBack(); await page.waitForTimeout(350);
t('terugknop sluit het blad', await page.evaluate(()=>!document.getElementById('sheet-root')));
t('app draait nog', await page.evaluate(()=>!!document.getElementById('app')));

console.log('=== Terugknop: wizard stapt terug ===');
await page.evaluate(()=>window.__qlog('moment')); await page.waitForTimeout(300);
await page.evaluate(()=>{window.__q.kies('situatie.trigger','afwijzing');window.__q.verder();}); await page.waitForTimeout(250);
await page.evaluate(()=>window.__q.verder()); await page.waitForTimeout(250);
t('op stap 3', (await page.evaluate(()=>document.getElementById('sheet-body').innerHTML)).includes('Stap 3 van 6'));
await page.goBack(); await page.waitForTimeout(300);
t('terug naar stap 2', (await page.evaluate(()=>document.getElementById('sheet-body')?.innerHTML||'')).includes('Stap 2 van 6'));
await page.goBack(); await page.waitForTimeout(300);
t('terug naar stap 1', (await page.evaluate(()=>document.getElementById('sheet-body')?.innerHTML||'')).includes('Stap 1 van 6'));
await page.goBack(); await page.waitForTimeout(300);
t('nogmaals terug sluit het blad', await page.evaluate(()=>!document.getElementById('sheet-root')));

console.log('=== Terugknop: tabblad ===');
await page.evaluate(()=>window.__tab('analyse')); await page.waitForTimeout(300);
await page.goBack(); await page.waitForTimeout(300);
t('terug vanaf Analyse gaat naar Vandaag',
  (await page.evaluate(()=>document.querySelector('.tabbar button.on .lbl').textContent))==='Vandaag');

console.log('=== Terugknop: uitleg ===');
await page.evaluate(()=>window.__tip(encodeURIComponent('Schema'),encodeURIComponent('Een diepgeworteld thema.'))); await page.waitForTimeout(250);
t('uitleg open', await page.evaluate(()=>!!document.querySelector('.tip-backdrop')));
await page.goBack(); await page.waitForTimeout(250);
t('terugknop sluit de uitleg', await page.evaluate(()=>!document.querySelector('.tip-backdrop')));

console.log('=== Terugknop: check-in ===');
await page.evaluate(()=>window.__startFlow()); await page.waitForTimeout(300);
await page.evaluate(()=>window.__flow.volgende()); await page.waitForTimeout(300);
const voorTerug = await page.evaluate(()=>document.querySelector('.step-head .kicker')?.textContent||'');
await page.goBack(); await page.waitForTimeout(300);
const naTerug = await page.evaluate(()=>document.querySelector('.step-head .kicker')?.textContent||'');
t('check-in stapt terug', voorTerug!==naTerug && naTerug.includes('stap 1'), voorTerug+' -> '+naTerug);
await page.goBack(); await page.waitForTimeout(300);
t('nogmaals terug verlaat de check-in', await page.evaluate(()=>!document.querySelector('.step-head')));

console.log('=== Snelkoppelingen van het startscherm ===');
for (const [actie, verwacht] of [['checkin','.step-head'],['moment','#sheet-root'],['positief','#sheet-root'],['emotie','#sheet-root']]) {
  await page.goto('http://localhost:8098/index.html?actie='+actie,{waitUntil:'networkidle'});
  await page.waitForTimeout(500);
  t(`snelkoppeling '${actie}' opent direct`, await page.evaluate(s=>!!document.querySelector(s), verwacht));
  t(`parameter uit de adresbalk gehaald (${actie})`, !(await page.evaluate(()=>location.search)));
}

console.log('=== Manifest ===');
const man = await page.evaluate(async () => (await fetch('./manifest.webmanifest')).json());
t('4 snelkoppelingen', man.shortcuts.length===4);
t('monochroom icoon aanwezig', man.icons.some(i=>i.purpose==='monochrome'));
t('maskable icoon aanwezig', man.icons.some(i=>i.purpose==='maskable'));
t('standalone weergave', man.display==='standalone');
t('screenshots voor het installatievenster', man.screenshots.length===3);

console.log('=== Screenshots voor het installatievenster ===');
await page.goto('http://localhost:8098/index.html',{waitUntil:'networkidle'}); await page.waitForTimeout(600);
await page.screenshot({path:'./screenshot-vandaag.png'});
await page.evaluate(()=>window.__tab('analyse')); await page.waitForTimeout(500);
await page.screenshot({path:'./screenshot-analyse.png'});
await page.evaluate(()=>{window.__tab('vandaag');window.__qlog('moment');}); await page.waitForTimeout(500);
await page.screenshot({path:'./screenshot-moment.png'});

console.log('\nJS-FOUTEN: ' + (fouten.length?JSON.stringify(fouten.slice(0,5)):'geen'));
console.log('=== RESULTAAT: '+pass+' geslaagd, '+fail+' gefaald ===');
await browser.close(); server.close();
if (fail || fouten.length) process.exitCode=1;
