/**
 * catalog.js — klinische inhoud van MindTrace.
 *
 * Eén bron van waarheid voor alle psychologische concepten. Elk item heeft:
 *   id      stabiele sleutel (nooit wijzigen — hij staat in opgeslagen data)
 *   label   wat je in de app leest
 *   uitleg  korte tekst voor het info-icoontje, in gewone taal
 *
 * Regel voor de uitleg: één of twee zinnen, tweede persoon, geen jargon
 * zonder vertaling. Je moet het tijdens het invullen in drie seconden snappen.
 */

/* ------------------------------------------------------------------ */
/* CONTEXT — de dagelijkse check-in                                    */
/* ------------------------------------------------------------------ */

export const CONTEXT_METINGEN = [
  { id: 'slaap',    label: 'Slaapkwaliteit', laag: 'slecht geslapen', hoog: 'uitgerust',
    uitleg: 'Hoe uitgerust voel je je vandaag? Slaap beïnvloedt hoe fel je reageert op stress — vaak meer dan we denken.' },
  { id: 'energie',  label: 'Energie', laag: 'leeg', hoog: 'vol energie',
    uitleg: 'Hoeveel brandstof heb je vandaag? Lage energie maakt oude patronen makkelijker om in te schieten.' },
  { id: 'spanning', label: 'Spanning', laag: 'ontspannen', hoog: 'gespannen',
    uitleg: 'Je basisniveau van onrust of stress, los van één specifieke gebeurtenis.' },
  { id: 'stemming', label: 'Stemming', laag: 'somber', hoog: 'opgewekt',
    uitleg: 'Je algemene gevoelstoon vandaag. Dit is je achtergrondmuziek, niet één losse emotie.' },
];

/* ------------------------------------------------------------------ */
/* TRIGGERS                                                            */
/* ------------------------------------------------------------------ */

export const TRIGGERS = [
  { id: 'afwijzing',      label: 'Afwijzing of kritiek',
    uitleg: 'Iemand keurde je af, bekritiseerde je, of je las het zo.' },
  { id: 'falen',          label: 'Fout gemaakt of gefaald',
    uitleg: 'Iets ging mis en jij voelde je daar verantwoordelijk voor.' },
  { id: 'controle',       label: 'Verlies van controle',
    uitleg: 'De situatie liep anders dan je wilde en je kon er weinig aan sturen.' },
  { id: 'overprikkeling', label: 'Overprikkeld, te veel',
    uitleg: 'Te veel indrukken, taken of mensen tegelijk.' },
  { id: 'buitengesloten', label: 'Buitengesloten of eenzaam',
    uitleg: 'Je hoorde er niet bij, werd overgeslagen, of voelde je alleen.' },
  { id: 'onrecht',        label: 'Onrecht of oneerlijkheid',
    uitleg: 'Iets voelde oneerlijk — tegenover jou of tegenover iemand anders.' },
  { id: 'verplichting',   label: 'Verplichting of verantwoordelijkheid',
    uitleg: 'Er werd iets van je verwacht, of je legde jezelf iets op.' },
  { id: 'conflict',       label: 'Conflict of confrontatie',
    uitleg: 'Een botsing, ruzie of een gesprek waar je tegenop zag.' },
  { id: 'lichamelijk',    label: 'Lichamelijk ongemak',
    uitleg: 'Pijn, moeheid, honger of ziekte kleurde hoe je reageerde.' },
  { id: 'anders',         label: 'Anders / onduidelijk',
    uitleg: 'Je merkte het gevoel wel, maar de aanleiding is onduidelijk. Ook dat is bruikbare informatie.' },
];

/* ------------------------------------------------------------------ */
/* EMOTIES — granulariteit helpt: preciezer benoemen = beter reguleren */
/* ------------------------------------------------------------------ */

export const EMOTIES = [
  { id: 'angst',       label: 'Angst',       familie: 'bedreiging', uitleg: 'Verwachting van gevaar of dat iets misgaat.' },
  { id: 'paniek',      label: 'Paniek',      familie: 'bedreiging', uitleg: 'Acute, overweldigende angst — vaak met sterke lichamelijke sensaties.' },
  { id: 'onrust',      label: 'Onrust',      familie: 'bedreiging', uitleg: 'Vage spanning zonder duidelijke bron.' },
  { id: 'boosheid',    label: 'Boosheid',    familie: 'grens',      uitleg: 'Er werd een grens overschreden of iets voelde oneerlijk.' },
  { id: 'irritatie',   label: 'Irritatie',   familie: 'grens',      uitleg: 'Milde boosheid, vaak bij herhaalde kleine frustraties.' },
  { id: 'frustratie',  label: 'Frustratie',  familie: 'grens',      uitleg: 'Je wordt geblokkeerd in iets wat je wilt bereiken.' },
  { id: 'verdriet',    label: 'Verdriet',    familie: 'verlies',    uitleg: 'Reactie op verlies of gemis.' },
  { id: 'teleurstelling', label: 'Teleurstelling', familie: 'verlies', uitleg: 'De werkelijkheid bleef achter bij wat je hoopte.' },
  { id: 'eenzaamheid', label: 'Eenzaamheid', familie: 'verlies',    uitleg: 'Gemis van verbinding, ook als er mensen om je heen zijn.' },
  { id: 'leegte',      label: 'Leegte',      familie: 'verlies',    uitleg: 'Afwezigheid van gevoel of betekenis — vaak een teken van afsluiten.' },
  { id: 'schaamte',    label: 'Schaamte',    familie: 'zelfbeeld',  uitleg: 'Het gevoel dat er iets mis is met jou als persoon.' },
  { id: 'schuld',      label: 'Schuldgevoel', familie: 'zelfbeeld', uitleg: 'Het gevoel dat je iets verkeerd hebt gedaan. Anders dan schaamte: dit gaat over gedrag, niet over wie je bent.' },
  { id: 'onzekerheid', label: 'Onzekerheid', familie: 'zelfbeeld',  uitleg: 'Twijfel aan je eigen kunnen of waarde.' },
  { id: 'jaloezie',    label: 'Jaloezie of afgunst', familie: 'zelfbeeld', uitleg: 'Pijn bij wat een ander heeft of krijgt.' },
  { id: 'blijdschap',  label: 'Blijdschap',  familie: 'positief',   uitleg: 'Plezier, vreugde, lichtheid.' },
  { id: 'trots',       label: 'Trots',       familie: 'positief',   uitleg: 'Waardering voor iets wat jij hebt gedaan of bent.' },
  { id: 'dankbaarheid',label: 'Dankbaarheid',familie: 'positief',   uitleg: 'Waardering voor wat er is of wat je kreeg.' },
  { id: 'kalmte',      label: 'Kalmte',      familie: 'positief',   uitleg: 'Rust, ruimte, niets wat je hoeft op te lossen.' },
  { id: 'hoop',        label: 'Hoop',        familie: 'positief',   uitleg: 'Verwachting dat het goed kan komen.' },
  { id: 'opluchting',  label: 'Opluchting',  familie: 'positief',   uitleg: 'Spanning die wegvalt nadat iets voorbij is.' },
  { id: 'verbondenheid', label: 'Verbondenheid', familie: 'positief', uitleg: 'Het gevoel er echt bij te horen of gezien te worden.' },
];

export const EMOTIE_FAMILIES = {
  bedreiging: { label: 'Bedreiging', kleur: 'amber' },
  grens:      { label: 'Grens',      kleur: 'rood' },
  verlies:    { label: 'Verlies',    kleur: 'blauw' },
  zelfbeeld:  { label: 'Zelfbeeld',  kleur: 'paars' },
  positief:   { label: 'Positief',   kleur: 'groen' },
};

/* ------------------------------------------------------------------ */
/* LICHAAM — interoceptie: waar zit het gevoel?                        */
/* ------------------------------------------------------------------ */

export const LICHAAM = [
  { id: 'hoofd',    label: 'Hoofd',            uitleg: 'Druk, pijn, mist of malende gedachten.' },
  { id: 'keel',     label: 'Keel',             uitleg: 'Brok, dichtgeknepen gevoel, moeite met slikken.' },
  { id: 'borst',    label: 'Borst',            uitleg: 'Druk, bonzen, benauwd of juist warm en open.' },
  { id: 'maag',     label: 'Maag of buik',     uitleg: 'Knoop, misselijkheid, vlinders, holle bodem.' },
  { id: 'schouders',label: 'Nek en schouders', uitleg: 'Optrekken, verkramping, hardheid.' },
  { id: 'armen',    label: 'Armen of handen',  uitleg: 'Trillen, tintelen, ballen van vuisten.' },
  { id: 'benen',    label: 'Benen',            uitleg: 'Slap, rusteloos, wiebelen, willen weglopen.' },
  { id: 'algeheel', label: 'Hele lichaam',     uitleg: 'Warmte, kou, uitputting of onrust door je hele lijf.' },
  { id: 'niets',    label: 'Niets gemerkt',    uitleg: 'Geen lichamelijk signaal opgemerkt. Ook dat zegt iets — soms staat het contact even uit.' },
];

/* ------------------------------------------------------------------ */
/* COGNITIE — CGT                                                      */
/* ------------------------------------------------------------------ */

export const DENKFOUTEN = [
  { id: 'rampdenken',   label: 'Rampdenken',
    uitleg: 'Je springt naar het ergst mogelijke scenario alsof het al vaststaat.' },
  { id: 'zwartwit',     label: 'Zwart-witdenken',
    uitleg: 'Alles is geweldig of waardeloos, zonder tussenweg.' },
  { id: 'gedachtelezen',label: 'Gedachtelezen',
    uitleg: 'Je weet zeker wat een ander denkt, zonder het gecheckt te hebben.' },
  { id: 'voorspellen',  label: 'De toekomst voorspellen',
    uitleg: 'Je behandelt een gok over later als een feit.' },
  { id: 'overgeneralisatie', label: 'Overgeneraliseren',
    uitleg: 'Eén gebeurtenis wordt "altijd" of "nooit".' },
  { id: 'personalisatie',label: 'Personaliseren',
    uitleg: 'Je trekt je aan wat weinig of niets met jou te maken had.' },
  { id: 'emotioneel',   label: 'Emotioneel redeneren',
    uitleg: 'Omdat het zo voelt, moet het waar zijn.' },
  { id: 'moeten',       label: 'Moeten-denken',
    uitleg: 'Strenge regels over hoe jij of anderen horen te zijn.' },
  { id: 'filteren',     label: 'Negatief filteren',
    uitleg: 'Je pikt het ene minpunt eruit en de rest verdwijnt.' },
  { id: 'diskwalificeren', label: 'Het positieve wegstrepen',
    uitleg: 'Wat goed ging telt niet: geluk, toeval, of het hoort gewoon zo.' },
  { id: 'labelen',      label: 'Labelen',
    uitleg: 'Van "ik deed dit dom" naar "ik ben dom".' },
  { id: 'vergroten',    label: 'Vergroten of verkleinen',
    uitleg: 'Je fouten door een vergrootglas, je kwaliteiten door een verkleinglas.' },
];

/* ------------------------------------------------------------------ */
/* SCHEMATHERAPIE — Young, volledige 18 in 5 domeinen                  */
/* ------------------------------------------------------------------ */

export const SCHEMA_DOMEINEN = {
  verbinding:   { label: 'Onverbondenheid & Afwijzing', uitleg: 'Behoefte aan veiligheid, stabiliteit en zorg kwam tekort.' },
  autonomie:    { label: 'Verzwakte Autonomie',         uitleg: 'Vertrouwen in eigen kunnen en zelfstandigheid kwam tekort.' },
  grenzen:      { label: 'Verzwakte Grenzen',           uitleg: 'Realistische grenzen en zelfsturing kwamen tekort.' },
  gerichtheid:  { label: 'Gerichtheid op Anderen',      uitleg: 'Eigen behoeften ondergeschikt gemaakt aan die van anderen.' },
  waakzaamheid: { label: 'Overmatige Waakzaamheid',     uitleg: 'Spontaniteit en plezier ingeruild voor controle en presteren.' },
};

export const SCHEMAS = [
  { id: 'verlating',      label: 'Verlating & Instabiliteit', domein: 'verbinding',
    uitleg: 'De verwachting dat mensen die je nodig hebt weggaan of onbetrouwbaar zijn.' },
  { id: 'wantrouwen',     label: 'Wantrouwen & Misbruik', domein: 'verbinding',
    uitleg: 'De verwachting dat anderen je zullen kwetsen, gebruiken of bedriegen.' },
  { id: 'verwaarlozing',  label: 'Emotionele Verwaarlozing', domein: 'verbinding',
    uitleg: 'Het gevoel dat je nooit genoeg warmte, begrip of steun krijgt.' },
  { id: 'tekortschieten', label: 'Tekortschieten & Schaamte', domein: 'verbinding',
    uitleg: 'Het gevoel innerlijk gebrekkig te zijn — als ze je echt kenden, haakten ze af.' },
  { id: 'isolement',      label: 'Sociaal Isolement', domein: 'verbinding',
    uitleg: 'Het gevoel er nergens echt bij te horen, anders te zijn dan de rest.' },
  { id: 'afhankelijkheid',label: 'Afhankelijkheid & Onbekwaamheid', domein: 'autonomie',
    uitleg: 'Het gevoel het dagelijks leven niet aan te kunnen zonder hulp van anderen.' },
  { id: 'kwetsbaarheid',  label: 'Kwetsbaarheid voor Onheil', domein: 'autonomie',
    uitleg: 'Overdreven angst dat er een ramp, ziekte of ongeluk gebeurt.' },
  { id: 'verstrengeling', label: 'Verstrengeling & Onderontwikkeld Zelf', domein: 'autonomie',
    uitleg: 'Zo verweven met iemand anders dat je eigen identiteit vervaagt.' },
  { id: 'falen_schema',   label: 'Falen', domein: 'autonomie',
    uitleg: 'De overtuiging dat je fundamenteel minder capabel bent dan anderen.' },
  { id: 'rechten',        label: 'Zich Rechten Toe-eigenen', domein: 'grenzen',
    uitleg: 'Het gevoel recht te hebben op uitzonderingen, of moeite met nee horen.' },
  { id: 'zelfcontrole',   label: 'Onvoldoende Zelfcontrole', domein: 'grenzen',
    uitleg: 'Moeite om frustratie te verdragen of impulsen uit te stellen.' },
  { id: 'onderwerping',   label: 'Onderwerping', domein: 'gerichtheid',
    uitleg: 'Je eigen wil opzijzetten om conflict, afkeuring of verlating te voorkomen.' },
  { id: 'zelfopoffering', label: 'Zelfopoffering', domein: 'gerichtheid',
    uitleg: 'Zoveel voor anderen zorgen dat je jezelf structureel tekortdoet.' },
  { id: 'goedkeuring',    label: 'Goedkeuring & Erkenning Zoeken', domein: 'gerichtheid',
    uitleg: 'Je waarde hangt af van wat anderen van je vinden.' },
  { id: 'negativisme',    label: 'Negativisme & Pessimisme', domein: 'waakzaamheid',
    uitleg: 'Je aandacht gaat automatisch naar wat mis kan gaan.' },
  { id: 'emotieremming',  label: 'Emotionele Geremdheid', domein: 'waakzaamheid',
    uitleg: 'Gevoelens en impulsen inhouden om controle te houden of afkeuring te vermijden.' },
  { id: 'hoge_eisen',     label: 'Meedogenloze Eisen', domein: 'waakzaamheid',
    uitleg: 'Een lat die zo hoog ligt dat goed nooit goed genoeg is.' },
  { id: 'bestraffing',    label: 'Bestraffing', domein: 'waakzaamheid',
    uitleg: 'De overtuiging dat fouten hard afgestraft horen te worden — bij jezelf of bij anderen.' },
];

export const MODI = [
  { id: 'kwetsbaar_kind',        label: 'Kwetsbaar Kind', cat: 'kind',
    uitleg: 'Je voelt je klein, bang, alleen of hulpeloos — als het kind dat je ooit was.' },
  { id: 'boos_kind',             label: 'Boos Kind', cat: 'kind',
    uitleg: 'Felle, ongefilterde woede omdat een behoefte niet gezien werd.' },
  { id: 'impulsief_kind',        label: 'Impulsief Kind', cat: 'kind',
    uitleg: 'Je wilt het nu, zonder de gevolgen mee te wegen.' },
  { id: 'vrolijk_kind',          label: 'Vrolijk Kind', cat: 'kind',
    uitleg: 'Speels, spontaan, licht. Dit is een gezonde modus — die mag er ook zijn.' },
  { id: 'onderworpen_overgever', label: 'Onderworpen Overgever', cat: 'coping',
    uitleg: 'Je past je aan, cijfert jezelf weg en doet wat de ander wil.' },
  { id: 'afstandelijke_beschermer', label: 'Afstandelijke Beschermer', cat: 'coping',
    uitleg: 'Je zet je gevoel uit: afstand, leegte, "het maakt niet uit".' },
  { id: 'zelfsusser',            label: 'Afstandelijke Zelfsusser', cat: 'coping',
    uitleg: 'Je dempt het gevoel met iets prettigs of afleidends: scrollen, eten, drinken, werken, gamen.' },
  { id: 'overcompenseerder',     label: 'Overcompenseerder', cat: 'coping',
    uitleg: 'Je gaat in de aanval of tegenaanval: presteren, controleren, gelijk halen, kleineren.' },
  { id: 'straffende_ouder',      label: 'Straffende Ouder', cat: 'ouder',
    uitleg: 'De stem die zegt dat je het verdient om je rot te voelen.' },
  { id: 'eisende_ouder',         label: 'Eisende Ouder', cat: 'ouder',
    uitleg: 'De stem die zegt dat het beter, sneller en meer moet.' },
  { id: 'gezonde_volwassene',    label: 'Gezonde Volwassene', cat: 'volwassene',
    uitleg: 'Het deel dat kan kalmeren, afwegen en voor je opkomen. Dit is waar je naartoe wilt.' },
];

export const MODUS_CATS = {
  kind:       { label: 'Kindmodi',      uitleg: 'Rauwe gevoelens die uit vroeger komen.' },
  coping:     { label: 'Copingmodi',    uitleg: 'Manieren waarop je jezelf beschermt tegen die gevoelens.' },
  ouder:      { label: 'Oudermodi',     uitleg: 'Overgenomen stemmen die straffen of eisen.' },
  volwassene: { label: 'Gezonde modus', uitleg: 'Het deel dat wijs en mild kan kiezen.' },
};

export const KERNBEHOEFTEN = [
  { id: 'gehechtheid',  label: 'Gehechtheid & Veiligheid',
    uitleg: 'Mogen rekenen op mensen die er zijn en je accepteren.' },
  { id: 'autonomie',    label: 'Autonomie & Competentie',
    uitleg: 'Zelf mogen bepalen en het gevoel dat je iets kunt.' },
  { id: 'expressie',    label: 'Vrijheid om te Voelen',
    uitleg: 'Je gevoelens en behoeften mogen laten zien zonder afgestraft te worden.' },
  { id: 'spontaniteit', label: 'Spontaniteit & Spel',
    uitleg: 'Ruimte voor plezier, rust en dingen doen zonder nut.' },
  { id: 'grenzen',      label: 'Realistische Grenzen',
    uitleg: 'Duidelijkheid en zelfsturing — weten waar het ophoudt.' },
];

/* ------------------------------------------------------------------ */
/* ACT — de psychologische bewegingsruimte                             */
/* ------------------------------------------------------------------ */

export const ACT_METINGEN = [
  { id: 'fusie', label: 'Verstrengeling met de gedachte', laag: 'ik zag het als een gedachte', hoog: 'het was de waarheid',
    uitleg: 'Hoe vast zat je aan die gedachte? Laag betekent dat je hem kon zien als iets wat je hoofd produceert, hoog dat hij samenviel met de werkelijkheid.' },
  { id: 'vermijding', label: 'Ruimte voor het gevoel', laag: 'ik duwde het weg', hoog: 'ik liet het er zijn',
    uitleg: 'Kon je het gevoel toelaten, of ging je energie naar het wegkrijgen ervan? Wegduwen werkt kort en kost lang.' },
  { id: 'aanwezigheid', label: 'Aanwezig in het moment', laag: 'op de automatische piloot', hoog: 'ik merkte wat er gebeurde',
    uitleg: 'Was je erbij, of merkte je pas achteraf wat er gebeurde?' },
  { id: 'zelfcompassie', label: 'Hoe je jezelf behandelde', laag: 'hard en kritisch', hoog: 'mild en steunend',
    uitleg: 'Sprak je tegen jezelf zoals je tegen een goede vriend zou spreken?' },
];

export const ACTIE_FUNCTIES = [
  { id: 'wegduwen',  label: 'Het gevoel wegkrijgen',
    uitleg: 'De actie diende vooral om ongemak te dempen of te ontlopen. Werkt meestal direct, en houdt het patroon in stand.' },
  { id: 'controle',  label: 'Controle of zekerheid pakken',
    uitleg: 'Je probeerde grip te krijgen op iets onzekers — checken, plannen, geruststelling zoeken.' },
  { id: 'aanpassen', label: 'De ander tevredenstellen',
    uitleg: 'Je koos wat de relatie kalm hield, ook als het jou iets kostte.' },
  { id: 'opbouwen',  label: 'Iets opbouwen wat ertoe doet',
    uitleg: 'De actie bracht je richting iets wat je belangrijk vindt, ook al was hij oncomfortabel.' },
];

/* ------------------------------------------------------------------ */
/* POSITIEF — savoring en corrigerende ervaringen                      */
/* ------------------------------------------------------------------ */

export const POSITIEF_TYPES = [
  { id: 'genoten',     label: 'Ergens van genoten',
    uitleg: 'Een moment dat prettig was. Er even bij stilstaan versterkt dat het blijft hangen.' },
  { id: 'gelukt',      label: 'Iets is gelukt',
    uitleg: 'Iets waar je moeite voor deed en dat werkte — hoe klein ook.' },
  { id: 'verbinding',  label: 'Echt contact gehad',
    uitleg: 'Een moment waarop je je gezien of verbonden voelde.' },
  { id: 'gezond_gekozen', label: 'Gezonde Volwassene aan zet',
    uitleg: 'Je merkte een oud patroon op en koos toch anders. Dit is precies wat je wilt zien groeien.' },
  { id: 'grens',       label: 'Grens aangegeven',
    uitleg: 'Je zei nee, of gaf aan wat je nodig had.' },
  { id: 'dankbaar',    label: 'Dankbaar voor iets',
    uitleg: 'Iets wat er gewoon was en waardering verdient.' },
];

/* ------------------------------------------------------------------ */
/* WAARDEN — het Levenskompas                                          */
/* ------------------------------------------------------------------ */

export const DEFAULT_KOMPAS_DOMEINEN = [
  'Relaties & Familie',
  'Werk & Prestatie',
  'Gezondheid & Vitaliteit',
  'Persoonlijke Groei',
  'Vrije Tijd & Plezier',
  'Verbondenheid & Gemeenschap',
];

export const KOMPAS_UITLEG =
  'Geef per levensgebied aan hoe goed je gedrag de laatste tijd paste bij wat je daar écht belangrijk vindt. ' +
  'Dit gaat niet over hoe goed het gáát, maar over of je koers klopt.';

/* ------------------------------------------------------------------ */
/* LOOKUP-HULP                                                         */
/* ------------------------------------------------------------------ */

const INDEX = {};
function bouwIndex(naam, lijst) {
  INDEX[naam] = Object.create(null);
  lijst.forEach((item, i) => { INDEX[naam][item.id] = Object.assign({ volgorde: i }, item); });
}
bouwIndex('trigger', TRIGGERS);
bouwIndex('emotie', EMOTIES);
bouwIndex('lichaam', LICHAAM);
bouwIndex('denkfout', DENKFOUTEN);
bouwIndex('schema', SCHEMAS);
bouwIndex('modus', MODI);
bouwIndex('kernbehoefte', KERNBEHOEFTEN);
bouwIndex('actieFunctie', ACTIE_FUNCTIES);
bouwIndex('positiefType', POSITIEF_TYPES);

/** Zoek een concept op. Geeft null bij een onbekende id (bijv. uit oude data). */
export function zoek(soort, id) {
  if (!id || !INDEX[soort]) return null;
  return INDEX[soort][id] || null;
}

/** Label van een concept, met veilige terugval op de ruwe id. */
export function label(soort, id) {
  const item = zoek(soort, id);
  return item ? item.label : (id ? String(id) : '');
}

/** Controleert of een id bestaat in de catalogus — gebruikt door de validatie. */
export function bestaat(soort, id) {
  return !!zoek(soort, id);
}

/** Alle geldige id's van een soort. */
export function idsVan(soort) {
  return INDEX[soort] ? Object.keys(INDEX[soort]) : [];
}

/* ------------------------------------------------------------------ */
/* SUGGESTIES — houdt lange lijsten behapbaar                          */
/* ------------------------------------------------------------------ */

export const TRIGGER_SUGGESTIES = {
  afwijzing:      { schemas: ['tekortschieten', 'verwaarlozing', 'goedkeuring'], modi: ['kwetsbaar_kind', 'straffende_ouder', 'onderworpen_overgever'], emoties: ['schaamte', 'verdriet', 'onzekerheid'] },
  falen:          { schemas: ['tekortschieten', 'falen_schema', 'hoge_eisen'],   modi: ['straffende_ouder', 'kwetsbaar_kind', 'overcompenseerder'], emoties: ['schaamte', 'teleurstelling', 'angst'] },
  controle:       { schemas: ['kwetsbaarheid', 'zelfcontrole', 'verlating'],     modi: ['boos_kind', 'impulsief_kind', 'afstandelijke_beschermer'], emoties: ['onrust', 'frustratie', 'angst'] },
  overprikkeling: { schemas: ['zelfopoffering', 'hoge_eisen', 'emotieremming'],  modi: ['afstandelijke_beschermer', 'zelfsusser', 'boos_kind'], emoties: ['irritatie', 'onrust', 'leegte'] },
  buitengesloten: { schemas: ['isolement', 'verlating', 'verwaarlozing'],        modi: ['kwetsbaar_kind', 'afstandelijke_beschermer'], emoties: ['eenzaamheid', 'verdriet', 'jaloezie'] },
  onrecht:        { schemas: ['wantrouwen', 'onderwerping', 'rechten'],          modi: ['boos_kind', 'overcompenseerder'], emoties: ['boosheid', 'frustratie'] },
  verplichting:   { schemas: ['zelfopoffering', 'onderwerping', 'hoge_eisen'],   modi: ['onderworpen_overgever', 'eisende_ouder'], emoties: ['onrust', 'irritatie', 'schuld'] },
  conflict:       { schemas: ['onderwerping', 'wantrouwen', 'emotieremming'],    modi: ['onderworpen_overgever', 'overcompenseerder', 'afstandelijke_beschermer'], emoties: ['angst', 'boosheid', 'onrust'] },
  lichamelijk:    { schemas: ['kwetsbaarheid', 'zelfcontrole'],                  modi: ['kwetsbaar_kind', 'zelfsusser'], emoties: ['irritatie', 'onrust'] },
  anders:         { schemas: [], modi: [], emoties: [] },
};
