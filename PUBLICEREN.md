# MindTrace publiceren op GitHub — stap voor stap

Deze handleiding gaat ervan uit dat je nog geen ervaring met GitHub hebt.
Alles gebeurt in de browser; je hoeft niets te installeren. Reken op een
kwartier voor de app en nog tien minuten voor de Google Sheets-koppeling.

---

## Stap 1 — GitHub-account (overslaan als je er een hebt)

1. Ga naar https://github.com en kies **Sign up**.
2. Doorloop de stappen (e-mail, wachtwoord, gebruikersnaam).
   Je **gebruikersnaam** wordt onderdeel van het adres van je app:
   `https://<gebruikersnaam>.github.io/mindtrace/` — kies dus iets wat je
   niet erg vindt in een URL.

## Stap 2 — Nieuwe repository aanmaken

1. Klik rechtsboven op **+** → **New repository**.
2. **Repository name:** `mindtrace`
   Let op: deze naam moet overeenkomen met `"id": "/mindtrace/"` in
   `manifest.webmanifest`. Kies je toch een andere naam, pas dan éérst dat
   ene regeltje in het manifest aan, anders ziet Chrome de app later als een
   nieuwe installatie.
3. **Public** of **Private** — allebei prima. Ook bij Private is de
   gepubliceerde app straks bereikbaar voor wie de URL kent; alleen de
   broncode is dan afgeschermd. Je ingevoerde gegevens staan hoe dan ook
   uitsluitend op je eigen telefoon en komen nooit op GitHub terecht.
4. Vink **niets** aan bij "Initialize this repository" (geen README, geen
   .gitignore) — die bestanden zitten al in het pakket.
5. Klik **Create repository**.

## Stap 3 — Bestanden uploaden (inclusief de mappen)

Eerst het probleem kennen: de knop **choose your files** op de uploadpagina
kan alleen losse bestanden kiezen — mappen worden platgeslagen of overgeslagen.
Mappen komen alleen mee door ze te **slepen**. En `.github`, `.gitignore` en
`.nojekyll` zijn verborgen bestanden; die zie je pas na het aanzetten van
verborgen items in je bestandsbeheer.

### Route 1 — mappen slepen (snelst, probeer dit eerst)

1. Open je repository → **Add file → Upload files**. Laat dit tabblad open.
2. Open ernaast je bestandsbeheer in de MindTrace-map en zet verborgen
   bestanden aan:
   - Windows: tab *Beeld* → vinkje *Verborgen items*
   - Linux (Bestanden/Nautilus): **Ctrl+H**
   - Mac (Finder): **Cmd+Shift+punt**
3. Selecteer alle **losse bestanden** in de hoofdmap — behalve
   `google-apps-script.gs` — en sleep ze in het uploadvak.
4. Sleep daarna de **map `src` zelf** in hetzelfde vak (de map, niet de
   inhoud ervan). Controleer in de lijst dat er paden mét schuine strepen
   staan: `src/main.js`, `src/core/model.js`, enzovoort. Staan er alleen
   losse namen zonder strepen, dan is de structuur plat: verwijder ze uit de
   lijst (kruisje) en sleep de map opnieuw.
5. Sleep ook de map **`.github`** erin en controleer op
   `.github/workflows/deploy.yml` in de lijst.
6. Klik onderaan **Commit changes**.

### Route 2 — mappen handmatig aanmaken (werkt altijd)

De truc is tweeledig: GitHub maakt mappen aan zodra je in een bestandsnaam
een `/` typt, en een bestaande map kun je binnenlopen om dáár te uploaden.

1. Upload alle losse bestanden uit de hoofdmap via **Add file → Upload
   files** → *choose your files* → **Commit changes**. (Krijg je
   `.gitignore` en `.nojekyll` niet mee: niet erg, die zijn met de
   Actions-route optioneel.)
2. **Add file → Create new file**. Typ als bestandsnaam:
   `src/core/tijdelijk.txt` — bij elke `/` zie je een map ontstaan. Zet er
   één letter in als inhoud en klik **Commit changes**.
3. Klik in de bestandslijst op `src` → `core`; je staat nu ín die map.
   **Add file → Upload files** → kies de zes bestanden uit jouw `src/core`
   (`analyse.js`, `model.js`, `nav.js`, `store.js`, `sync.js`, `util.js`)
   → **Commit changes**.
4. Klik bovenin het kruimelpad op `src` → **Add file → Upload files** →
   kies `main.js` → commit.
5. Herhaal stap 2–3 voor de andere mappen:
   - `src/data/tijdelijk.txt` aanmaken → in `src/data` uploaden: `catalog.js`
   - `src/ui/tijdelijk.txt` aanmaken → in `src/ui` uploaden: `charts.js`,
     `components.js`, `dashboard.js`, `flow.js`, `instellingen.js`,
     `logboek.js`, `qlog.js`
6. `deploy.yml` gaat het makkelijkst zonder uploaden: **Add file → Create
   new file**, typ als naam exact `.github/workflows/deploy.yml`, open het
   bestand op je computer in een teksteditor, kopieer de volledige inhoud,
   plak die in het grote vak en klik **Commit changes**.
7. Ruim de drie `tijdelijk.txt`-bestanden op: bestand aanklikken →
   prullenbak-icoon rechtsboven → **Commit changes**.

### Eindcontrole

De hoofdpagina van je repository moet tonen:

- mappen `.github` en `src`
- `index.html`, `styles.css`, `sw.js`, `manifest.webmanifest`
- de vier `icon-*.png` en drie `screenshot-*.png`
- `LEESMIJ.md`, `PUBLICEREN.md`, `package.json` en de vijf testbestanden

Klik door: `src/core` bevat 6 bestanden, `src/data` 1, `src/ui` 7, en
`.github/workflows` bevat `deploy.yml`. **Laat `google-apps-script.gs`
weg** — dat hoort in Google, niet op GitHub.

## Stap 4 — GitHub Pages aanzetten

1. Ga in je repository naar **Settings** (tandwiel, rechts in de balk).
2. Kies links **Pages**.
3. Bij **Source**: kies **GitHub Actions** (niet "Deploy from a branch").
4. Er is geen opslaan-knop; de keuze staat direct.

## Stap 5 — Controleren dat het uitrollen gelukt is

1. Ga naar het tabblad **Actions** bovenin je repository.
2. Je ziet een werkstroom "Uitrollen naar GitHub Pages". Die is
   waarschijnlijk al gestart door je upload. Een geel bolletje = bezig,
   groen vinkje = klaar (duurt 1 à 2 minuten), rood kruis = mislukt.
3. Bij een rood kruis: klik erop en lees welke stap faalde. Faalt de stap
   "Tests draaien", dan ontbreekt er waarschijnlijk een bestand of is de
   mapstructuur niet meegekomen — vergelijk de bestandslijst met stap 3.
4. Draaide er niets? Dan mist `.github/workflows/deploy.yml` — zie het
   kader bij stap 3.

Bij het groene vinkje staat je app op:

    https://<gebruikersnaam>.github.io/mindtrace/

## Stap 6 — Op je Android-telefoon installeren

1. Open dat adres in **Chrome** op je telefoon.
2. Er verschijnt een installatiekaart in de app zelf, of gebruik menu **⋮ →
   App installeren**. Chrome toont daarbij de schermafbeeldingen en
   omschrijving uit het manifest.
3. MindTrace staat nu op je startscherm: opent zonder browserbalk, werkt
   offline, de terugknop gedraagt zich als in een echte app, en met lang
   indrukken op het icoon krijg je snelkoppelingen (Dagcheck-in, Moeilijk
   moment, Positief moment, Emotie).

Stond de Kompas-versie al op dit toestel? Open MindTrace dan gewoon op
hetzelfde adres: bestaande gegevens worden bij de eerste start automatisch
overgenomen (je ziet er een melding van). Stond de oude versie op een
*ander* adres, gebruik dan Instellingen → Back-up downloaden op de oude en
Herstellen op de nieuwe.

## Stap 7 — Google Sheets koppelen (aanbevolen als back-up)

1. Ga naar https://sheets.google.com en maak een lege spreadsheet, noem
   hem bijvoorbeeld "MindTrace data".
2. Menu **Extensies → Apps Script**.
3. Verwijder de voorbeeldcode en plak de volledige inhoud van
   `google-apps-script.gs`.
4. Bovenin het script staat:
   `var GEDEELD_GEHEIM = 'verander-dit-in-je-eigen-wachtwoord';`
   Vervang de tekst tussen de aanhalingstekens door een zelfverzonnen
   wachtwoord. Onthoud het — je vult het zo ook in de app in.
5. Klik **Implementeren → Nieuwe implementatie**.
6. Tandwieltje naast "Type selecteren" → **Web-app**.
   - Uitvoeren als: **Ik**
   - Wie heeft toegang: **Iedereen**
     (Dit klinkt eng maar is nodig om zonder Google-inlog te kunnen
     ontvangen. Het gedeelde geheim zorgt dat alleen jouw app mag
     schrijven; verder kan niemand er iets mee.)
7. Klik **Implementeren**, geef eenmalig toestemming (kies je account →
   "Geavanceerd" → "Doorgaan" als Google waarschuwt over een niet-
   geverifieerde app — dat is jouw eigen script).
8. Kopieer de **Web-app-URL** (eindigt op `/exec`).
9. In MindTrace: **Instellingen → Google Sheets** → plak de URL, vul
   **hetzelfde** geheim in → **Opslaan** → **Test**. Je hoort "Bevestigd
   ontvangen" te zien.

Vanaf nu gaat elke invoer automatisch naar je Sheet, chronologisch op het
moment van de gebeurtenis. Wat offline werd ingevoerd, gaat vanzelf alsnog
mee zodra er verbinding is.

## De app later bijwerken

1. Ga in GitHub naar het bestand dat je wilt wijzigen, klik op het
   potloodje, wijzig, en klik **Commit changes**. (Meerdere bestanden
   tegelijk: **Add file → Upload files** en sleep de nieuwe versies erin —
   bestaande bestanden worden overschreven.)
2. De werkstroom draait automatisch: tests, cacheversie stempelen,
   uitrollen. Niets handmatigs.
3. Op je telefoon verschijnt onderin een balkje "Nieuwe versie
   beschikbaar". De app herlaadt pas als jij op **Bijwerken** tikt — nooit
   midden in een invoer.

Enige aandachtspunt: voeg je ooit een **nieuw** bestand toe, zet het dan
ook in de `SHELL`-lijst in `sw.js`, anders werkt dat bestand niet offline.

## Als er iets misgaat

| Probleem | Oorzaak en oplossing |
| --- | --- |
| Actions-tab blijft leeg | `.github/workflows/deploy.yml` ontbreekt — zie stap 3 |
| Rood kruis bij "Tests draaien" | Bestand vergeten of mapstructuur plat geüpload — vergelijk met de lijst in stap 3 |
| 404 op de app-URL | Pages staat niet op "GitHub Actions" (stap 4), of de eerste run is nog bezig |
| App laadt maar blijft wit | Mapstructuur klopt niet: `src/core/…`, `src/data/…`, `src/ui/…` moeten exact zo heten |
| "Geweigerd" bij de Sheets-test | Geheim in de app en in het script zijn niet identiek, of stap 6 stond niet op Iedereen/Ik |
| Telefoon toont oude versie | Even wachten op het bijwerk-balkje, of de app volledig sluiten en heropenen |
