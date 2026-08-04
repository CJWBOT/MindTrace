import * as M from './src/core/model.js';
import * as C from './src/data/catalog.js';

let pass = 0, fail = 0;
const t = (n, c, x) => { if (c) { pass++; console.log('  PASS  '+n); } else { fail++; console.log('  FAIL  '+n+(x!==undefined?' -> '+x:'')); } };

console.log('=== 1. Catalogus-integriteit ===');
const groepen = { trigger: C.TRIGGERS, emotie: C.EMOTIES, lichaam: C.LICHAAM,
  denkfout: C.DENKFOUTEN, schema: C.SCHEMAS, modus: C.MODI,
  kernbehoefte: C.KERNBEHOEFTEN, actieFunctie: C.ACTIE_FUNCTIES, positiefType: C.POSITIEF_TYPES };
for (const [naam, lijst] of Object.entries(groepen)) {
  const ids = lijst.map(i => i.id);
  t(naam+': unieke ids', new Set(ids).size === ids.length);
  t(naam+': elk item heeft label + uitleg', lijst.every(i => i.label && i.uitleg && i.uitleg.length > 15));
}
t('18 schemas (volledige Young-set)', C.SCHEMAS.length === 18, C.SCHEMAS.length);
t('11 modi (incl. zelfsusser)', C.MODI.length === 11, C.MODI.length);
t('elk schema in geldig domein', C.SCHEMAS.every(s => C.SCHEMA_DOMEINEN[s.domein]));
t('elke modus in geldige categorie', C.MODI.every(m => C.MODUS_CATS[m.cat]));
t('elke emotie in geldige familie', C.EMOTIES.every(e => C.EMOTIE_FAMILIES[e.familie]));
t('positieve emoties aanwezig', C.EMOTIES.filter(e => e.familie === 'positief').length >= 6);
let sugOk = true;
for (const [tr, s] of Object.entries(C.TRIGGER_SUGGESTIES)) {
  if (!C.bestaat('trigger', tr)) sugOk = false;
  s.schemas.forEach(x => { if (!C.bestaat('schema', x)) { sugOk = false; console.log('    bad schema:', x); } });
  s.modi.forEach(x => { if (!C.bestaat('modus', x)) { sugOk = false; console.log('    bad modus:', x); } });
  s.emoties.forEach(x => { if (!C.bestaat('emotie', x)) { sugOk = false; console.log('    bad emotie:', x); } });
}
t('alle suggesties verwijzen naar bestaande ids', sugOk);
t('elke trigger heeft suggesties', C.TRIGGERS.every(x => C.TRIGGER_SUGGESTIES[x.id]));

console.log('=== 2. Validatie en opschoning ===');
t('onbekende id wordt geweigerd', M.maakEntry({kind:'patroon', schemawerk:{schema:'bestaat-niet'}}).schemawerk === null);
t('geldige id blijft', M.maakEntry({kind:'patroon', schemawerk:{schema:'verlating'}}).schemawerk.schema === 'verlating');
t('score buiten bereik geklemd', M.maakEntry({kind:'kompas', kompas:{domeinen:['a'],scores:[99]}}).kompas.scores[0] === 10);
t('negatieve score geklemd naar 0', M.maakEntry({kind:'checkin', context:{energie:-5}}).context.energie === 0);
t('tekst afgekapt op 2000', M.maakEntry({kind:'moment', situatie:{tekst:'x'.repeat(5000)}}).situatie.tekst.length === 2000);
t('controletekens gestript', M.schoonTekst('a\u0000b\u0007c') === 'abc');
t('newline blijft behouden', M.schoonTekst('regel1\nregel2') === 'regel1\nregel2');
t('NaN wordt null', M.schoonScore('geen getal') === null);
t('lege string wordt null', M.schoonScore('') === null);
t('0 blijft 0 (niet null)', M.schoonScore(0) === 0);
t('duplicaten in lijst weg', M.maakEntry({kind:'emotie', emotie:{lichaam:['borst','borst','keel']}}).emotie.lichaam.length === 2);
t('onbekende in lijst weg', M.maakEntry({kind:'emotie', emotie:{lichaam:['borst','nep']}}).emotie.lichaam.join() === 'borst');
t('geloofwaardigheid 0-100', M.maakEntry({kind:'gedachte', cognitie:{gedachte:'x', geloofwaardigheid:180}}).cognitie.geloofwaardigheid === 100);
t('onbekend kind valt terug op moment', M.maakEntry({kind:'onzin'}).kind === 'moment');
t('lege sectie wordt null', M.maakEntry({kind:'moment', emotie:{}}).emotie === null);
t('heeftInhoud false bij leeg', M.heeftInhoud(M.maakEntry({kind:'moment'})) === false);
t('heeftInhoud true bij notitie', M.heeftInhoud(M.maakEntry({kind:'moment', notitie:'iets'})) === true);

console.log('=== 3. Tijdregistratie ===');
const gisteren = new Date(Date.now() - 86400000).toISOString();
const e1 = M.maakEntry({kind:'moment', occurredAt: gisteren, notitie:'x'});
t('occurredAt behouden', e1.occurredAt === gisteren);
t('createdAt is nu, los van occurredAt', e1.createdAt !== gisteren);
t('zonder occurredAt = createdAt', (() => { const e = M.maakEntry({kind:'moment', notitie:'x'}); return e.occurredAt === e.createdAt; })());
t('kapotte datum geweigerd', M.schoonTijd('niet-een-datum') === null);
t('jaar 1850 geweigerd', M.schoonTijd('1850-01-01T00:00:00Z') === null);
t('jaar 2200 geweigerd', M.schoonTijd('2200-01-01T00:00:00Z') === null);
const delen = M.lokaleDelen('2026-08-04T14:35:00');
t('lokale delen datum', delen.datum === '2026-08-04', delen.datum);
t('lokale delen tijd', delen.tijd === '14:35', delen.tijd);
t('uur beschikbaar voor analyse', delen.uur === 14);

console.log('=== 4. Chronologie ===');
const mk = (iso, id) => M.maakEntry({id, kind:'moment', occurredAt:iso, notitie:'n'});
const ongeordend = [mk('2026-08-03T10:00:00Z','c'), mk('2026-08-01T10:00:00Z','a'), mk('2026-08-02T10:00:00Z','b')];
const gesorteerd = M.sorteerChronologisch(ongeordend);
t('gesorteerd op gebeurtenismoment', gesorteerd.map(e=>e.id).join('') === 'abc', gesorteerd.map(e=>e.id).join(''));
t('sorteren muteert origineel niet', ongeordend[0].id === 'c');
t('achteraf gelogd komt op juiste plek', (() => {
  const laat = M.maakEntry({id:'z', kind:'moment', occurredAt:'2026-08-01T12:00:00Z', notitie:'later ingevoerd'});
  return M.sorteerChronologisch([...gesorteerd, laat]).map(e=>e.id).join('') === 'azbc';
})());

console.log('=== 5. Platte projectie ===');
const vol = M.maakEntry({
  kind:'moment', occurredAt:'2026-08-04T09:15:00',
  context:{slaap:6,energie:4,spanning:7,stemming:3},
  situatie:{tekst:'iets op werk', trigger:'afwijzing'},
  emotie:{primair:'schaamte', secundair:['verdriet','onzekerheid'], intensiteit:8, lichaam:['borst','keel']},
  cognitie:{gedachte:'ik kan niks', geloofwaardigheid:85, denkfouten:['labelen','zwartwit'], alternatief:'ik maakte één fout', geloofwaardigheidNa:40},
  schemawerk:{schema:'tekortschieten', modus:'straffende_ouder', kernbehoefte:'gehechtheid'},
  act:{fusie:8, vermijding:3, aanwezigheid:4, zelfcompassie:2},
  gedrag:{tekst:'weggelopen', functie:'wegduwen', termijn:'kort', plezier:2, voldoening:1},
  kompas:{domeinen:C.DEFAULT_KOMPAS_DOMEINEN, scores:[5,4,6,3,7,5]},
  notitie:'test',
});
const rij = M.naarPlat(vol);
t('rij heeft exact alle kolommen', JSON.stringify(Object.keys(rij).sort()) === JSON.stringify(M.KOLOMMEN.slice().sort()));
t('geen undefined in rij', Object.values(rij).every(v => v !== undefined && v !== null));
t('gebeurtenis_datum uit occurredAt', rij.gebeurtenis_datum === '2026-08-04');
t('meervoudige emoties met | gescheiden', rij.emotie_secundair === 'verdriet|onzekerheid');
t('denkfouten met | gescheiden', rij.denkfouten === 'labelen|zwartwit');
t('kompas uitgeklapt naar 6 kolomparen', rij.kompas6_score === 5 && rij.kompas1_label === 'Relaties & Familie');
t('lege secties geven lege string', M.naarPlat(M.maakEntry({kind:'kompas', kompas:{domeinen:['a'],scores:[5]}})).gedachte === '');
t('schema_versie meegeschreven', rij.schema_versie === 2);
t('kolomvolgorde stabiel: id eerst', M.KOLOMMEN[0] === 'id');
t('score 0 gaat als 0 mee, niet als leeg', M.naarPlat(M.maakEntry({kind:'checkin', context:{energie:0}})).context_energie === 0);

console.log('=== 6. Migratie v1 -> v2 ===');
const v1 = {
  id:'oud-1', tijdstip:'2026-07-01T08:30:00.000Z', datum:'2026-07-01', tijd:'10:30',
  type_invoer:'volledige_flow', situatie_tekst:'oude situatie',
  trigger_label:'Afwijzing of kritiek', trigger_index:0, intensiteit_score:7,
  schema_label:'Tekortschieten & Schaamte', schema_index:3,
  modus_label:'Straffende Ouder', modus_index:7,
  kernbehoefte_label:'Gehechtheid & Veiligheid', kernbehoefte_index:0,
  actie_keuze:'korte_termijn', actie_tekst:'weggelopen',
  lk1_label:'Relaties & Familie', lk1_score:4, lk2_label:'Werk & Prestatie', lk2_score:6,
  lk3_label:'Gezondheid & Vitaliteit', lk3_score:5, lk4_label:'Persoonlijke Groei', lk4_score:7,
  lk5_label:'Vrije Tijd & Plezier', lk5_score:3, lk6_label:'Verbondenheid & Gemeenschap', lk6_score:5,
};
const gem = M.migreerV1Entry(v1);
t('id behouden (sync blijft kloppen)', gem.id === 'oud-1');
t('type omgezet naar kind', gem.kind === 'moment');
t('trigger label -> id', gem.situatie.trigger === 'afwijzing');
t('schema label -> id', gem.schemawerk.schema === 'tekortschieten');
t('modus label -> id', gem.schemawerk.modus === 'straffende_ouder');
t('kernbehoefte label -> id', gem.schemawerk.kernbehoefte === 'gehechtheid');
t('intensiteit naar emotie-sectie', gem.emotie.intensiteit === 7);
t('actie_keuze -> termijn', gem.gedrag.termijn === 'kort');
t('kompas volledig over', gem.kompas.scores.length === 6 && gem.kompas.scores[0] === 4);
t('occurredAt uit oud tijdstip', gem.occurredAt === '2026-07-01T08:30:00.000Z');
t('testrijen worden overgeslagen', M.migreerV1Entry({id:'t', type_invoer:'verbindingstest', tijdstip:'2026-07-01T08:00:00Z'}) === null);

const dataset = M.migreerDataset([v1, {id:'t2', type_invoer:'verbindingstest', tijdstip:'2026-07-01T08:00:00Z'}, null, vol]);
t('dataset mixt v1 en v2', dataset.entries.length === 2, dataset.entries.length);
t('migratie-teller klopt', dataset.gemigreerd === 1);
t('ongeldige items geteld als overgeslagen', dataset.overgeslagen === 2, dataset.overgeslagen);
t('resultaat chronologisch', dataset.entries[0].occurredAt < dataset.entries[1].occurredAt);
t('v2 entry blijft ongewijzigd door migratie', M.migreerDataset([vol]).entries[0].id === vol.id);

console.log('=== 7. Samenvoegen (herstel uit back-up) ===');
const samen = M.voegSamen([vol], [vol, gem]);
t('duplicaat op id niet toegevoegd', samen.toegevoegd === 1, samen.toegevoegd);
t('totaal klopt', samen.entries.length === 2);
t('samengevoegd is chronologisch', samen.entries[0].occurredAt < samen.entries[1].occurredAt);

console.log('=== RESULTAAT: '+pass+' geslaagd, '+fail+' gefaald ===');
if (fail) process.exitCode = 1;
