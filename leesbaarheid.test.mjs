// Controleert dat in Analyse niets buiten beeld valt of wordt afgekapt,
// ook niet met extreem lange, zelf ingevulde namen op een smal scherm.
// Vereist playwright: npm i -D playwright && npx playwright install chromium
let pw;
try { pw = (await import('playwright')).default; }
catch (e) { console.log('playwright niet geinstalleerd -- deze test wordt overgeslagen'); process.exit(0); }
const { chromium } = pw;
import http from 'http'; import fs from 'fs'; import path from 'path';
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png'};
const root=process.cwd();
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(root,p);if(!fs.existsSync(f)){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);});
await new Promise(r=>server.listen(8086,r));
const b=await chromium.launch();
let pass=0,fail=0;const t=(n,c,x)=>{if(c){pass++;console.log('  PASS  '+n);}else{fail++;console.log('  FAIL  '+n+(x!==undefined?' -> '+x:''));}};
for (const breedte of [320,360,412]) {
const page=await (await b.newContext({viewport:{width:breedte,height:700},deviceScaleFactor:2,isMobile:true,hasTouch:true})).newPage();
const fouten=[];page.on('pageerror',e=>fouten.push(e.message));
await page.goto('http://localhost:8086/index.html',{waitUntil:'networkidle'});
await page.evaluate(()=>{const dag=n=>{const d=new Date();d.setDate(d.getDate()-n);d.setHours(9);return d.toISOString();};const es=[];
 const dom=['Zorgvoorzelfenandereninbalansbrengenzonderdatikmezelfverlies','Werk','Een heel erg lang levensgebied met veel woorden erin','G','Vrije Tijd & Plezier','Verbondenheid & Gemeenschap'];
 for(let n=12;n>=0;n--){es.push({schemaVersion:2,id:'s'+n,occurredAt:dag(n),createdAt:dag(n),kind:'checkin',context:{slaap:5,energie:n%10,spanning:5,stemming:(n*3)%10},situatie:{tekst:'Een lange situatiebeschrijving met Zonderspatieszonderspatieszonderspatieszonderspaties erin om afbreken te testen',trigger:'afwijzing'},emotie:{primair:'schaamte',secundair:[],intensiteit:n%10,lichaam:[]},cognitie:null,schemawerk:null,act:null,gedrag:null,positief:null,kompas:{domeinen:dom,scores:[n%10,5,4,7,3,5]},notitie:''});}
 localStorage.setItem('mindtrace:entries',JSON.stringify(es));});
await page.reload({waitUntil:'networkidle'});await page.waitForTimeout(400);
await page.evaluate(()=>window.__tab('analyse'));await page.waitForTimeout(500);
const r=await page.evaluate(()=>{const sc=document.querySelector('.screen').getBoundingClientRect();const f=[];
 document.querySelectorAll('.screen *').forEach(el=>{const q=el.getBoundingClientRect();if(q.width&&(q.right>sc.right+1||q.left<sc.left-1))f.push(el.tagName+' '+(el.textContent||'').slice(0,30));});
 document.querySelectorAll('.screen svg text').forEach(t=>{const q=t.getBoundingClientRect();const s=t.closest('svg').getBoundingClientRect();if(q.right>s.right+1||q.left<s.left-1)f.push('svgtext buiten svg: '+t.textContent);});
 return {f, hscroll:document.documentElement.scrollWidth>innerWidth};});
t(`${breedte}px: niets buiten beeld`, r.f.length===0, JSON.stringify(r.f.slice(0,5)));
t(`${breedte}px: geen horizontaal scrollen`, !r.hscroll);
t(`${breedte}px: geen afgekapte (…) labels in grafieken`, await page.evaluate(()=>![...document.querySelectorAll('.screen svg text')].some(x=>x.textContent.includes('…'))));
t(`${breedte}px: volledige domeinnaam leesbaar`, await page.evaluate(()=>document.querySelector('.kompas-legenda').textContent.includes('Zorgvoorzelfenandereninbalansbrengenzonderdatikmezelfverlies')));
// Logboek: invoer met lange teksten openklappen
await page.evaluate(()=>window.__tab('logboek'));await page.waitForTimeout(300);
await page.evaluate(()=>{const b=document.querySelector('.entry');b&&b.click();});await page.waitForTimeout(300);
const lb=await page.evaluate(()=>{const sc=document.querySelector('.screen').getBoundingClientRect();const f=[];
 document.querySelectorAll('.screen *').forEach(el=>{const q=el.getBoundingClientRect();if(q.width&&(q.right>sc.right+1||q.left<sc.left-1))f.push(el.tagName+' '+(el.textContent||'').slice(0,25));});
 return {f, open:!!document.querySelector('.detail')};});
t(`${breedte}px: logboek-invoer opengeklapt`, lb.open);
t(`${breedte}px: logboek niets buiten beeld`, lb.f.length===0, JSON.stringify(lb.f.slice(0,4)));
t(`${breedte}px: geen JS-fouten`, fouten.length===0, fouten.join('; '));
}
console.log('=== RESULTAAT: '+pass+' geslaagd, '+fail+' gefaald ===');
await b.close();server.close();
if (fail) process.exitCode=1;
