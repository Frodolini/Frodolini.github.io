// Lagar hjelpar-indeks.json: all teksten hjelparen på imstord.no får svare ut frå.
// Køyr:  node verktoy/lag-hjelpar-indeks.mjs      (ingen pakkar trengst, berre Node)
//
// 1. Les HTML-filene i rota.  2. Tek vekk alt som ikkje er tekst.
// 3. Deler teksten i bitar på om lag 1200 teikn, med overskrifta først.
// Edge-funksjonen «hjelpar» hentar fila og gjer bitane om til tal (embeddings).
//
// Kode 101-kursa ligg i JavaScript (LEKSJONAR). Derifrå tek vi tittel og forklaring,
// men IKKJE oppgåvene – elles kunne elevane spørje hjelparen om fasiten.
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { avkod, rein, tilTekst, del, lagBit, skriv } from "./tekst.mjs";

const ROT = fileURLToPath(new URL("..", import.meta.url));
// Ikkje noko å svare ut frå, eller eldre versjonar av spel
const HOPP_OVER = new Set(["404.html", "hjelp.html", "klasseskjerm.html", "aksjespel.html",
  "piano.html", "piano2.html", "piano3.html", "plimko.html", "plimko2.html"]);

// Hentar LEKSJONAR-lista ut av eit Kode 101-kurs. Oppgåvesjekkane er funksjonar som aldri blir køyrde her.
function leksjonar(kjelde) {
  const start = kjelde.search(/^const LEKSJONAR = \[/m);
  if (start < 0) return [];
  // Hjelparane kursa brukar for å vise kode: ex("…"), ex`…`, c`…` og nokre til
  const ra = (s, ...v) => s?.raw ? String.raw(s, ...v) : String(s);
  const esc = (...a) => ra(...a).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const pre = (...a) => `<pre>${esc(...a)}</pre>`;
  const kjende = { ex: pre, exUtan: pre, exPg: pre, utdrag: pre, fil: (_, k) => pre(k ?? ""), R_: ra, dok: () => "", c: esc, kode: esc, esc, escH: esc, htmlEsc: esc, E: esc };
  const ukjende = new Proxy(kjende, {
    has: (_, k) => typeof k === "string" && (k in kjende || !(k in globalThis)),
    get: (_, k) => k === Symbol.unscopables ? undefined : kjende[k] ?? ((...a) => {
      console.warn(`  Ukjend hjelpar i kurset: ${k}(${String(a[0]).slice(0, 40)})`);
      return "";
    }),
  });
  // «\n];» kan òg stå inne i eit kodeeksempel, så prøv neste til lista let seg lese
  for (let slutt = start; (slutt = kjelde.indexOf("\n];", slutt + 1)) > 0;) {
    const liste = kjelde.slice(kjelde.indexOf("[", start), slutt + 2);
    let les;
    try { les = new Function("u", `with (u) { return ${liste}; }`); } catch { continue; }
    return les(ukjende);
  }
  throw new Error("Fann ikkje slutten på LEKSJONAR");
}

const bitar = new Map();
function leggTil(side, tittel, overskrift, tekst) {
  for (const t of del(tekst)) {
    if (t.replace(/[^\p{L}]/gu, "").length < 40) continue; // berre knappar og tal
    const b = lagBit(side, tittel, overskrift, t);
    bitar.set(b.hash, b);
  }
}

const filer = readdirSync(ROT).filter((f) => /\.html?$/.test(f) && !HOPP_OVER.has(f)).sort();
for (const fil of filer) {
  const kjelde = readFileSync(join(ROT, fil), "utf8");
  const tittel = rein(kjelde.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? fil);
  const side = fil === "index.html" ? "" : fil;
  const om = avkod(kjelde.match(/<meta name="description" content="([^"]*)"/i)?.[1] ?? "");
  if (om) leggTil(side, tittel, "Kort om sida", om);

  const kurs = leksjonar(kjelde);
  if (kurs.length) {
    leggTil(side, tittel, "Innhaldet i kurset", kurs.map((l, i) => `Leksjon ${i + 1}: ${rein(l.tittel)}`).join("\n"));
    kurs.forEach((l, i) => leggTil(side, tittel, `Leksjon ${i + 1}: ${rein(l.tittel)}`,
      tilTekst(`${l.laerer ? `<p>Du lærer ${l.laerer}</p>` : ""}${l.html ?? ""}`).replace(/\u0001\d /g, "")));
    continue;
  }
  // Vanleg side: del på overskriftene, og ta med overskrifta over som samanheng
  const sti = [], oversikt = new Map(); // oversikta svarar på «kva finst her?» og «kvar byrjar eg?»
  for (const del1 of ("\n" + tilTekst(kjelde.slice(kjelde.search(/<body/i)))).split("\n\u0001")) {
    const m = del1.match(/^(\d) ([^\n]*)\n?([\s\S]*)$/);
    if (!m) { leggTil(side, tittel, "", del1.trim()); continue; }
    sti.length = Math.min(sti.length, Number(m[1]) - 1);
    sti[Number(m[1]) - 1] = m[2];
    if (m[1] === "2") oversikt.set(m[2], []);
    else if (m[1] === "3") oversikt.get(sti[1])?.push(m[2]);
    leggTil(side, tittel, sti.slice(1).filter(Boolean).join(" – "), m[3].trim());
  }
  for (const [del2, under] of oversikt) {
    const punkt = under.filter((u) => !/[?.]$/.test(u) && under.indexOf(u) === under.lastIndexOf(u));
    if (punkt.length < 2) continue;
    const start = /^Etappe/.test(punkt[0]) ? `Kvar skal eg byrje på ${del2}? Byrj med ${punkt[0]}. Gå så vidare i denne rekkjefølgja:\n` : "";
    leggTil(side, tittel, `${del2} – oversikt, i rekkjefølgje`, start + punkt.map((u) => "- " + u).join("\n"));
  }
}

const ut = [...bitar.values()];
skriv(join(ROT, "hjelpar-indeks.json"), ut);
console.log(`${ut.length} bitar frå ${new Set(ut.map((b) => b.side)).size} sider, ${ut.reduce((n, b) => n + b.tekst.length, 0)} teikn`);
