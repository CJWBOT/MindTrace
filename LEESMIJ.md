# MindTrace

Persoonlijke tracker voor reflectie op basis van cognitieve gedragstherapie,
schematherapie en ACT. Draait volledig zelfstandig in de browser: geen server,
geen externe scripts, geen buildstap. Werkt offline.

## Structuur

```
index.html                 app-shell
styles.css                 ontwerpsysteem
manifest.webmanifest       maakt installeren mogelijk
sw.js                      service worker (offline)
icon-*.png                 app-iconen
src/
  main.js                  opstart en navigatie
  core/
    model.js               datamodel, validatie, migratie v1 -> v2
    nav.js                 terugknop van Android
    store.js               opslag op het toestel
    sync.js                synchronisatie naar Google Sheets
    analyse.js             statistiek voor het dashboard
    util.js                gedeelde helpers
  data/
    catalog.js             alle psychologische concepten en hun uitleg
  ui/
    components.js          chips, sliders, tooltips, datum-tijdkiezer
    charts.js              radar, trend, heatmap, verbanden
    flow.js                dagelijkse check-in
    qlog.js                de zeven situatielogs
    dashboard.js           analysescherm
    logboek.js             chronologisch overzicht
    instellingen.js        beheer, koppeling, back-up
google-apps-script.gs      ontvanger voor Google Sheets (niet uploaden)
.github/workflows/         automatisch uitrollen naar GitHub Pages
screenshot-*.png           tonen Chrome in het installatievenster
```

Losse modules: je kunt één bestand aanpassen zonder de rest te raken, en
wijzigingen zijn in GitHub per onderdeel te volgen.

## Online zetten (GitHub)

1. Maak een repository, bijvoorbeeld `mindtrace`.
2. Upload alles behalve `google-apps-script.gs`, met dezelfde mappenstructuur
   (inclusief de map `.github/`).
3. Settings → Pages → Source: **GitHub Actions**.
4. Push naar `main`. De workflow draait de tests, stempelt de cacheversie en
   zet de app online op `https://<gebruikersnaam>.github.io/mindtrace/`.

Waarom via Actions en niet via "Deploy from a branch": de workflow vervangt de
cacheversie in `sw.js` automatisch door de commit-hash. Zonder dat moet je bij
elke wijziging handmatig een versienummer verhogen, en anders blijven telefoons
de oude versie uit hun cache serveren. Dat is de meest gemaakte fout bij het
bijwerken van een PWA, en die is hiermee weg.

Werkt het niet via Actions? Dan kun je ook `Deploy from a branch` (main, root)
gebruiken. Verhoog dan wél zelf `mindtrace-dev` in `sw.js` bij elke wijziging.

De gepubliceerde site is bereikbaar voor wie de URL kent, ook vanuit een privé
repository. Je ingevoerde gegevens staan uitsluitend op je eigen toestel en
worden nooit meegepubliceerd.

Let op: `id` in `manifest.webmanifest` staat op `/mindtrace/`. Noem je je repository
anders, pas dat dan aan — anders ziet Chrome de app bij een naamswijziging als
een nieuwe installatie.

## Op je Android-telefoon zetten

1. Open de URL in **Chrome**.
2. Er verschijnt een kaart bovenaan: **Installeren**. (Anders: menu ⋮ → App installeren.)
3. MindTrace komt op je startscherm en opent zonder browserbalk.

Wat je daarna krijgt:

- **Terugknop werkt zoals in een echte app.** Terug sluit een geopend blad of
  gaat een stap terug in een wizard, in plaats van de app af te sluiten
  midden in een invoer.
- **Snelkoppelingen**: houd het app-icoon ingedrukt voor Dagcheck-in,
  Moeilijk moment, Positief moment en Emotie. Die openen direct het juiste scherm.
- **Themapictogram** op Android 13 en nieuwer, en een adaptief icoon dat mee
  vormgeeft met je launcher.
- **Toetsenbord** duwt de inhoud omhoog in plaats van eroverheen te schuiven.
- **Bijwerken op jouw moment**: bij een nieuwe versie verschijnt onderin een
  balkje. Er wordt nooit ongevraagd herladen terwijl je zit te typen.

Werkt ook op iPhone en iPad, maar daar kan een website zichzelf niet
installeren: open in **Safari** → deelicoon → **Zet op beginscherm**.

Elk toestel houdt zijn eigen gegevens bij. Wil je ze gelijk hebben, gebruik dan
de Google Sheets-koppeling of een JSON-back-up.

## Google Sheets-koppeling

1. Maak een Google Sheet → Extensies → Apps Script.
2. Plak `google-apps-script.gs`.
3. Vervang bovenin `GEDEELD_GEHEIM` door een zelfverzonnen wachtwoord.
4. Implementeren → Nieuwe implementatie → **Web-app**.
   Uitvoeren als: **Ik**. Toegang: **Iedereen**. Implementeren.
5. Kopieer de `/exec`-URL.
6. In MindTrace: Instellingen → plak de URL, vul **hetzelfde** geheim in → Opslaan → Test.

Waarom een gedeeld geheim: een Apps Script Web App moet op "Iedereen" staan om
zonder Google-login te kunnen ontvangen. Het geheim zorgt dat alleen jouw app
mag schrijven. Het staat alleen op je toestel, nooit in deze repository.

Het script dedupliceert op `id` en sorteert het blad na elke batch op het
moment van de gebeurtenis. Achteraf gelogde momenten komen dus op de juiste
plek terecht, en opnieuw synchroniseren levert nooit dubbele regels op.

## Bijwerken

Push naar `main`. De workflow regelt de cacheversie zelf.

Eén ding blijft handwerk: **voeg je een nieuw bestand toe, zet het dan ook in
de `SHELL`-lijst in `sw.js`**. Staat het er niet in, dan werkt het niet offline.

## Data

Nieuwe velden komen in `KOLOMMEN` (in `model.js`) altijd **onderaan** erbij,
nooit ertussen. Bestaande sheets, grafieken en formules blijven dan kloppen;
het Apps Script vult per kolomnaam en voegt ontbrekende kolommen zelf toe.

Gegevens uit versie 1 worden bij de eerste start automatisch overgenomen,
inclusief hun id's, zodat je Sheet geen duplicaten krijgt.

## Tests

```
node model.test.js       datamodel en migratie
node analyse.test.js     statistiek en drempelwaarden
node gs.test.cjs          Apps Script met gesimuleerde Google-diensten
node integratie.test.mjs hele app in een gesimuleerde browser (vereist jsdom)
node android.test.mjs   terugknop, snelkoppelingen, manifest (vereist playwright)
node reactiviteit.test.mjs  tekstvelden die pas na typen iets tonen (vereist playwright)
node leesbaarheid.test.mjs  niets in Analyse buiten beeld, ook met lange namen (vereist playwright)
```

## Verantwoording

MindTrace is een hulpmiddel voor persoonlijke reflectie. Het stelt geen diagnose
en vervangt geen behandeling. Het dashboard toont samenhangen in je eigen
gegevens, geen oorzaken, en zwijgt bewust zolang er te weinig invoeren zijn om
iets betrouwbaars te zeggen.
