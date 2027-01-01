// Lagar hjelpar-indeks.json: all teksten hjelparen på imstord.no får svare ut frå.
// Køyr:  node verktoy/lag-hjelpar-indeks.mjs      (ingen pakkar trengst, berre Node)
//
// 1. Les HTML-filene i rota.  2. Tek vekk alt som ikkje er tekst.
// 3. Deler teksten i bitar på om lag 1200 teikn, med overskrifta først.
// Edge-funksjonen «hjelpar» hentar fila og gjer bitane om til tal (embeddings).
//
// Kode 101-kursa ligg i JavaScript (LEKSJONAR). Derifrå tek vi tittel og forklaring,
// men IKKJE oppgåvene – elles kunne elevane spørje hjelparen om fasiten.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROT = fileURLToPath(new URL("..", import.meta.url));
const MAKS = 1200;
// Ikkje noko å svare ut frå, eller eldre versjonar av spel
const HOPP_OVER = new Set(["404.html", "hjelp.html", "klasseskjerm.html", "aksjespel.html",
  "piano.html", "piano2.html", "piano3.html", "plimko.html", "plimko2.html"]);

const TEIKN = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", laquo: "«", raquo: "»",
  hellip: "…", rarr: "→", larr: "←", uarr: "↑", darr: "↓", times: "×", middot: "·", deg: "°", aring: "å", oslash: "ø", aelig: "æ",
  Aring: "Å", Oslash: "Ø", AElig: "Æ", eacute: "é", shy: "", bull: "•", copy: "©", minus: "−", le: "≤", ge: "≥", ne: "≠" };
const avkod = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (alt, k) =>
  k[0] === "#" ? String.fromCodePoint(/^#x/i.test(k) ? parseInt(k.slice(2), 16) : Number(k.slice(1))) : (TEIKN[k] ?? alt));
const rein = (s) => avkod(s.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();

// HTML → rein tekst. Overskrifter blir til «\u0001nivå tittel», så vi kan dele på dei etterpå.
function tilTekst(html) {
  return avkod(html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|svg|nav|button|select|template|noscript|canvas|textarea)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<(span|p|i)\b[^>]*aria-hidden="true"[^>]*>[^<]*<\/\1>/gi, "")
    .replace(/<(h[1-4]|summary)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, t, inn) => `\n\u0001${t[0] === "h" ? t[1] : 3} ${rein(inn)}\n`)
    .replace(/<a\b[^>]*\bhref="(https?:[^"]+|[\w./-]+\.html?(?:#[\w-]*)?|[\w-]+\/)"[^>]*>([\s\S]*?)<\/a>/gi,
      (_, url, inn) => { const t = rein(inn); return t ? `[${t}](${url.startsWith("http") ? url : "https://imstord.no/" + url.replace(/^index\.html$/, "")})` : ""; })
    .replace(/<li\b[^>]*>/gi, "\n- ")
    .replace(/<\/(td|th)>/gi, " | ")
    .replace(/<(\/?(p|div|section|ul|ol|table|tr|pre|details|article|header|footer|main|dt|dd|figure|figcaption|blockquote|label)|br|hr)\b[^>]*>/gi, "\n")
    .replace(/<[^>]*>/g, ""))
    .replace(/[ \t\u00a0]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n- *(?=\n)/g, "").replace(/\n{2,}/g, "\n").trim();
}

// Deler tekst i bitar på maks MAKS teikn, helst på linjeskift
function del(tekst) {
  const ut = [];
  let bit = "";
  for (const linje of tekst.split("\n").flatMap((l) => l.length > MAKS ? l.match(new RegExp(`.{1,${MAKS}}(?:\\s|$)|.{1,${MAKS}}`, "g")) : [l])) {
    if (bit && bit.length + linje.length > MAKS) { ut.push(bit); bit = ""; }
    bit += (bit ? "\n" : "") + linje;
  }
  if (bit) ut.push(bit);
  return ut;
}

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
    const rad = { side, tittel, overskrift, tekst: t };
    const hash = createHash("sha256").update(JSON.stringify(rad)).digest("hex").slice(0, 24);
    bitar.set(hash, { hash, ...rad });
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
writeFileSync(join(ROT, "hjelpar-indeks.json"), "[\n" + ut.map((b) => JSON.stringify(b)).join(",\n") + "\n]\n");
console.log(`${ut.length} bitar frå ${new Set(ut.map((b) => b.side)).size} sider, ${ut.reduce((n, b) => n + b.tekst.length, 0)} teikn`);
