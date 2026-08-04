import * as A from './src/core/analyse.js';
import { maakEntry } from './src/core/model.js';

let pass=0, fail=0;
const t=(n,c,x)=>{ if(c){pass++;console.log('  PASS  '+n);} else {fail++;console.log('  FAIL  '+n+(x!==undefined?' -> '+x:''));} };
const iso = (dagenGeleden, uur) => { const d=new Date(); d.setDate(d.getDate()-dagenGeleden); d.setHours(uur||12,0,0,0); return d.toISOString(); };

console.log('=== Frequenties ===');
const es = [
  maakEntry({kind:'moment', occurredAt:iso(0), situatie:{trigger:'afwijzing'}, schemawerk:{modus:'straffende_ouder'}}),
  maakEntry({kind:'moment', occurredAt:iso(1), situatie:{trigger:'afwijzing'}, schemawerk:{modus:'straffende_ouder'}}),
  maakEntry({kind:'moment', occurredAt:iso(2), situatie:{trigger:'afwijzing'}, schemawerk:{modus:'straffende_ouder'}}),
  maakEntry({kind:'moment', occurredAt:iso(3), situatie:{trigger:'afwijzing'}, schemawerk:{modus:'straffende_ouder'}}),
  maakEntry({kind:'moment', occurredAt:iso(4), situatie:{trigger:'conflict'}, schemawerk:{modus:'boos_kind'}}),
  maakEntry({kind:'moment', occurredAt:iso(5), situatie:{trigger:'conflict'}, schemawerk:{modus:'gezonde_volwassene'}}),
];
const f = A.frequenties(es, 'situatie.trigger', 'trigger');
t('telt correct', f[0].id==='afwijzing' && f[0].aantal===4, JSON.stringify(f[0]));
t('label uit catalogus', f[0].label==='Afwijzing of kritiek');
t('deel is fractie', Math.abs(f[0].deel - 4/6) < 0.01);
t('lijsten worden uitgeklapt', A.frequenties([maakEntry({kind:'emotie',emotie:{lichaam:['borst','keel']}})],'emotie.lichaam','lichaam').length===2);

console.log('=== Samenval en lift ===');
const sv = A.samenval(es, 'situatie.trigger','trigger','schemawerk.modus','modus');
const paar = sv.find(p=>p.a==='afwijzing' && p.b==='straffende_ouder');
t('paar gevonden', !!paar);
t('samen = 4', paar.samen===4);
t('kans = 1.0', paar.kans===1);
t('lift > 1 (vaker dan gemiddeld)', paar.lift>1, paar.lift);
t('zeldzame A onder drempel genegeerd', !sv.find(p=>p.a==='conflict'), 'conflict komt 2x voor, drempel is 4');

console.log('=== Correlatie ===');
t('pearson perfect positief', Math.abs(A.pearson([[1,1],[2,2],[3,3],[4,4]]) - 1) < 0.001);
t('pearson perfect negatief', Math.abs(A.pearson([[1,4],[2,3],[3,2],[4,1]]) + 1) < 0.001);
t('pearson zonder variatie = null', A.pearson([[1,5],[1,5],[1,5]])===null);
t('pearson te weinig punten = null', A.pearson([[1,2],[2,3]])===null);
const weinig = [maakEntry({kind:'checkin', occurredAt:iso(0), context:{slaap:3}, emotie:{intensiteit:8}})];
t('correlatie onder drempel = null', A.dagCorrelatie(weinig,'context.slaap','emotie.intensiteit')===null);
const veel = [];
for (let i=0;i<12;i++) veel.push(maakEntry({kind:'moment', occurredAt:iso(i), context:{slaap:10-i}, emotie:{intensiteit:i}}));
const c = A.dagCorrelatie(veel,'context.slaap','emotie.intensiteit');
t('correlatie boven drempel berekend', c && c.n===12, JSON.stringify(c));
t('negatieve samenhang herkend', c.r < -0.9, c.r);

console.log('=== Trends en kompas ===');
const kom = [
  maakEntry({kind:'kompas', occurredAt:iso(2), kompas:{domeinen:['a','b','c','d','e','f'], scores:[4,4,4,4,4,4]}}),
  maakEntry({kind:'kompas', occurredAt:iso(1), kompas:{domeinen:['a','b','c','d','e','f'], scores:[6,6,6,6,6,6]}}),
];
const kg = A.kompasGemiddelde(kom);
t('kompasgemiddelde', kg.scores[0]===5, JSON.stringify(kg.scores));
t('kompas dagreeks gesorteerd', A.kompasDagreeks(kom).map(p=>p.waarde).join()==='4,6');
t('dagreeks leeg zonder data', A.dagreeks([], 'context.energie').length===0);

console.log('=== Dagritme ===');
const r = A.dagritme([maakEntry({kind:'moment',occurredAt:iso(0,9)}), maakEntry({kind:'moment',occurredAt:iso(0,10)})]);
t('raster 7x6', r.raster.length===7 && r.raster[0].length===6);
t('telt in juiste blok', r.max===2);
t('totaal klopt', r.totaal===2);

console.log('=== Samenvatting ===');
const s = A.samenvatting(es);
t('totaal', s.totaal===6);
t('unieke dagen', s.dagen===6, s.dagen);
t('gezonde volwassene geteld', s.gezondGekozen===1);

console.log('=== Inzichten: terughoudend bij weinig data ===');
t('geen inzichten bij 1 invoer', A.inzichten(weinig).length===0, JSON.stringify(A.inzichten(weinig)));
t('geen inzichten bij lege lijst', A.inzichten([]).length===0);
// Realistischer: straffende_ouder is niet de standaard, maar wel dominant bij afwijzing.
const rijk = [
  ...es.slice(0,4),
  maakEntry({kind:'moment', occurredAt:iso(6), situatie:{trigger:'conflict'}, schemawerk:{modus:'boos_kind'}}),
  maakEntry({kind:'moment', occurredAt:iso(7), situatie:{trigger:'conflict'}, schemawerk:{modus:'afstandelijke_beschermer'}}),
  maakEntry({kind:'moment', occurredAt:iso(8), situatie:{trigger:'overprikkeling'}, schemawerk:{modus:'zelfsusser'}}),
  maakEntry({kind:'moment', occurredAt:iso(9), situatie:{trigger:'overprikkeling'}, schemawerk:{modus:'afstandelijke_beschermer'}}),
  maakEntry({kind:'moment', occurredAt:iso(10), situatie:{trigger:'falen'}, schemawerk:{modus:'gezonde_volwassene'}}),
  maakEntry({kind:'moment', occurredAt:iso(11), situatie:{trigger:'onrecht'}, schemawerk:{modus:'boos_kind'}}),
];
const inz = A.inzichten(rijk);
t('wel een patroon bij duidelijke samenhang', inz.length>0, inz.length);
t('inzicht heeft tekst en meta', inz[0].tekst && inz[0].meta);
t('inzicht noemt aantallen', /\d/.test(inz[0].meta));
t('max 6 inzichten', A.inzichten([...rijk,...rijk,...veel]).length<=6);

console.log('=== Gedachte-verschuiving ===');
const g = A.gedachteVerschuiving([
  maakEntry({kind:'gedachte', cognitie:{gedachte:'x', geloofwaardigheid:90, alternatief:'y', geloofwaardigheidNa:40}}),
  maakEntry({kind:'gedachte', cognitie:{gedachte:'x', geloofwaardigheid:80, alternatief:'y', geloofwaardigheidNa:30}}),
]);
t('gemiddelde daling', g.gemDaling===50, JSON.stringify(g));
t('null zonder paren', A.gedachteVerschuiving([])===null);

console.log('=== Periodefilter ===');
t('7 dagen filtert', A.filterPeriode(veel, 7).length===7, A.filterPeriode(veel,7).length);
t('alles geeft alles', A.filterPeriode(veel,'alles').length===12);

console.log('=== Emotiefamilies / domeinen / modusbalans ===');
const emo = [maakEntry({kind:'emotie',emotie:{primair:'schaamte',secundair:['verdriet']}})];
const ef = A.emotieFamilies(emo);
t('families geteld', ef.totaal===2 && ef.families.get('zelfbeeld')===1 && ef.families.get('verlies')===1);
const sd = A.schemaDomeinen([maakEntry({kind:'patroon',schemawerk:{schema:'verlating'}})]);
t('schemadomein herkend', sd[0].id==='verbinding', JSON.stringify(sd));
const mb = A.modusBalans(es);
t('modusbalans categorieën', mb.cats.get('ouder')===4 && mb.cats.get('volwassene')===1, JSON.stringify([...mb.cats]));

console.log('=== RESULTAAT: '+pass+' geslaagd, '+fail+' gefaald ===');
if (fail) process.exitCode=1;
