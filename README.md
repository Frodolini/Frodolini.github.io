# IMSTORD si sandkasse

Kurs, verktøy og spel til IT-undervisninga på Stord vidaregåande skule (IM-Stord).
Sida ligg ute på **https://imstord.no** via GitHub Pages (eige domene, sjå `CNAME`). Gamle adresser på frodolini.github.io blir sende vidare automatisk.

## Oppbygging

- **Alt er handskriven HTML.** Kvar side er éi sjølvstendig fil med eigen CSS og JavaScript, slik at ho kan opnast, kopierast og endrast utan å røre dei andre sidene. Det er ingen byggjesteg og ingen Jekyll (`.nojekyll`).
- **`index.html`** er framsida og lenkjer til alt. Ho har òg ein samanleggbar **«Min framdrift»**-boks med eksport og import (`.json`-fil eller tekstkode) for alle kurs, knappar og labbar lagra i `localStorage`. Ei ny side skal ha ei lenkje her med `data-fag="..."` på `<li>`-elementet (`drift`, `brukarstotte`, `utvikling`, `tek`, `spel` eller `anna`), og datoen i «Sist oppdatert» nedst på framsida skal oppdaterast. Attributtet `data-sok="..."` på same `<li>` er emneord frå innhaldet (t.d. DHCP), slik at søket finn sida.
- **Alle sider** skal ha `lang="nn"`, `<meta name="viewport">`, `<meta name="description">`, `favicon.svg` og ei lenkje tilbake til `index.html` (utanom `hjelp.html` og `klasseskjerm.html`, som er lagde for QR-kø og klasseromsskjerm).
- **`laeringsveg.html`** er ei rekkjefølgje gjennom faga for privatistar og elevar, med lenkjer til sidene her og til NDLA. Lagar du ei ny fagside, bør ho få eit steg der. Kvart steg har ein fast `data-id` som framdrifta er lagra på, så den må ikkje endrast.
- **`404.html`** blir vist når nokon går til ei adresse som ikkje finst.
- **`personvern.html`** fortel kva sida lagrar og kvar. Lagar du ei ny side som sender data til Supabase, Google-ark eller ei anna teneste, skal ho førast opp der. KI-sidene har eigen tabell (punkt 3).
- **Lenkjer internt** skal vere relative (`index.html`, `kortspel/`) eller peike på `https://imstord.no/`, ikkje på frodolini.github.io.
- **Hjelparen** (`hjelpar.js`) er den grøne bobla nede til høgre, som svarar på spørsmål om innhaldet på sida. Ei ny side skal ha `<script src="hjelpar.js" defer></script>` rett før `</body>` (utanom `hjelp.html`, `klasseskjerm.html` og `snake3d.html`). Endrar du tekst på ei side, oppdaterer hjelparen seg sjølv. Sjå eige avsnitt under.
- **«Ny»-merke** blir ikkje brukte lenger. Eldre versjonar av spel står samla under «Eldre versjonar» nedst i Spel.

## Andre repo som ligg under imstord.no

GitHub Pages i desse repoa blir viste under same domene:

- `kortspel` → https://imstord.no/kortspel/
- `brukarstotte-simulator` → https://imstord.no/brukarstotte-simulator/ (Vite/TypeScript – bygg med `npm run build` og legg `dist/` på greina `gh-pages`)
- `imstord` → https://imstord.no/imstord/ (VM i prompting)

## Seriar

| Serie | Filer | Lagring |
|---|---|---|
| Kode 101 | `*101.html` (CMD, PowerShell, Python, C#, Linux, Docker, SQL, Git, HTML/CSS, JavaScript, TypeScript) | `localStorage` i nettlesaren |
| Knappen | `*knappen.html` (bronse / sølv / gull – subnett, brannmur, VLAN, personvern, kryptering, innlogging, phishing) | `localStorage` i nettlesaren |
| Vg2-simulatorar & labbar | `intune-simulator`, `m365-admin-simulator`, `windows-brannmur`, `skrivarfeilsoking`, `itil-labben`, `hakk-og-fiks`, `ux-katastrofe`, `roslabben`, `feilsoking`, `testing`, `filsystem` | `localStorage` i nettlesaren |
| Kryptografi og innlogging | `rot13`, `hash`, `symmetrisk`, `asymmetrisk`, `passord`, `totp`, `passkeys`, `tpm`, `diffie-hellman`, `sertifikat` | – |
| Sanntid (Supabase) | `klassetavla.html`, `klasseskjerm.html`, `hjelp.html`, `ressursar.html`, `forbod.html` | Supabase med RLS (gratisprosjekt – kan bli sett på pause etter lang tid utan bruk) |
| Spel | `plimko*`, `piano*`, `snake3d`, `fagdactle`, `aksjespel*` | Varierer |

## Hjelparen (RAG)

1. `verktoy/lag-hjelpar-indeks.mjs` les alle sidene og deler teksten i bitar → `hjelpar-indeks.json`. Oppgåvene i Kode 101 er ikkje med, så ingen får fasiten.
2. Edge-funksjonen `supabase/functions/hjelpar` hentar fila frå GitHub, gjer nye bitar om til tal (embeddings, `text-embedding-3-small`) og lagrar dei i Supabase (pgvector, tabellen `hjelpar_bitar` – sjå `supabase/migrations/`).
3. Når nokon spør, finn databasen dei bitane som liknar mest på spørsmålet, og språkmodellen svarar berre ut frå dei, med lenkje til sidene.

**Oppdatering går av seg sjølv:** GitHub Actionen `.github/workflows/hjelpar-indeks.yml` køyrer steg 1 kvar gong ei HTML-side blir endra på `master`, og lagrar den nye indeksen som ein eigen commit. Køyr difor `git pull` før du held fram lokalt. Funksjonen ser etter ny indeks når nokon spør, høgst kvart tiande minutt.

**NDLA:** `verktoy/lag-ndla-indeks.mjs` hentar artiklane i Teknologiforståing, Driftsstøtte, Brukarstøtte og Utvikling frå det opne API-et til NDLA → `ndla-indeks.json`. Actionen gjer det kvar måndag. Løysingsforslag og artiklar med streng lisens er ikkje med. Innhaldet i `ndla-indeks.json` er frå [NDLA](https://ndla.no) og har lisensen CC BY-SA 4.0. Kvar bit har lenkja til artikkelen, der forfattarane står.

Svarmodellen kan bytast fritt i funksjonen. Embedding-modellen må vere den same heile tida – byter du han, må `hjelpar_bitar` tømast. Nøkkelen ligg som secret i Supabase (`OPENROUTER_API_KEY_HJELPAR`) og har eige kredittak på OpenRouter.

## Google Apps Script (`.gs`)

`.gs`-filene blir **ikkje** køyrde av GitHub Pages. Dei er bakenden for spel som brukar eit Google-ark som database, og blir limte inn i Apps Script frå arket (Utvidingar → Apps Script). Rettleiing står øvst i kvar fil.

- `aksjespel.gs` → `aksjespel.html`
- `aksjespel_v2.gs` → `aksjespel_v2.html`
- `piano4-toppliste.gs` → `piano4.html`

## Mediefiler

- `musikk/` – lyd og noter til *Fjordlys* (lenkja frå `index.html`)
- `pod/` – lydfiler til `pod1.html` og `pod2.html`

## Bruk

Alt på sida kan brukast fritt, òg i eiga undervisning. Programbibliotek og innhald frå andre følgjer sine eigne vilkår.
