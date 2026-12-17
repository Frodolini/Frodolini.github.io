# Frode si Sandkasse

Kurs, verktøy og spel til IT-undervisninga på Stord vidaregåande skule (IM-Stord).
Sida ligg ute på **https://frodolini.github.io** via GitHub Pages.

## Oppbygging

- **Alt er handskriven HTML.** Kvar side er éi sjølvstendig fil med eigen CSS og JavaScript, slik at ho kan opnast, kopierast og endrast utan å røre dei andre sidene. Det er ingen byggjesteg og ingen Jekyll (`.nojekyll`).
- **`index.html`** er framsida og lenkjer til alt. Ho har òg ein samanleggbar **«Min framdrift»**-boks med eksport og import (`.json`-fil eller tekstkode) for alle kurs, knappar og labbar lagra i `localStorage`. Ei ny side skal ha ei lenkje her med `data-fag="..."` på `<li>`-elementet (`drift`, `brukarstotte`, `utvikling`, `tek`, `spel` eller `anna`), og datoen i «Sist oppdatert» nedst på framsida skal oppdaterast.
- **Alle sider** skal ha `lang="nn"`, `<meta name="viewport">`, `favicon.svg` og ei lenkje tilbake til `index.html` (utanom `hjelp.html` og `klasseskjerm.html`, som er lagde for QR-kø og klasseromsskjerm).
- **`404.html`** blir vist når nokon går til ei adresse som ikkje finst.

## Seriar

| Serie | Filer | Lagring |
|---|---|---|
| Kode 101 | `*101.html` (CMD, PowerShell, Python, C#, Linux, Docker, SQL, Git, HTML/CSS, JavaScript, TypeScript) | `localStorage` i nettlesaren |
| Knappen | `*knappen.html` (bronse / sølv / gull – subnett, brannmur, VLAN, personvern, kryptering, innlogging, phishing) | `localStorage` i nettlesaren |
| Vg2-simulatorar & labbar | `intune-simulator`, `m365-admin-simulator`, `windows-brannmur`, `skrivarfeilsoking`, `itil-labben`, `hakk-og-fiks`, `ux-katastrofe`, `roslabben`, `feilsoking`, `testing` | `localStorage` i nettlesaren |
| Kryptografi og innlogging | `rot13`, `hash`, `symmetrisk`, `asymmetrisk`, `passord`, `totp`, `passkeys`, `tpm`, `diffie-hellman`, `sertifikat` | – |
| Sanntid (Supabase) | `klassetavla.html`, `klasseskjerm.html`, `hjelp.html`, `ressursar.html` | Supabase med RLS |
| Spel | `plimko*`, `piano*`, `snake3d`, `fagdactle`, `aksjespel*` | Varierer |

## Google Apps Script (`.gs`)

`.gs`-filene blir **ikkje** køyrde av GitHub Pages. Dei er bakenden for spel som brukar eit Google-ark som database, og blir limte inn i Apps Script frå arket (Utvidingar → Apps Script). Rettleiing står øvst i kvar fil.

- `aksjespel.gs` → `aksjespel.html`
- `aksjespel_v2.gs` → `aksjespel_v2.html`
- `piano4-toppliste.gs` → `piano4.html`

## Mediefiler

- `musikk/` – lyd og noter til *Fjordlys* (lenkja frå `index.html`)
- `pod/` – lydfiler til `pod1.html` og `pod2.html`
