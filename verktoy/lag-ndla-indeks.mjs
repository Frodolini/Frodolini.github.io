// Lagar ndla-indeks.json: fagartiklane frå NDLA i faga til Frode, så hjelparen kan svare ut frå dei òg.
// Køyr:  node verktoy/lag-ndla-indeks.mjs      (GitHub Actionen gjer det kvar veke)
//
// 1. Taksonomi-API-et gjev alle emna og ressursane i kvart fag.   2. Artikkel-API-et gjev teksten.
// Berre opne lisensar er med (CC BY, CC BY-SA, CC0), og kvar bit har lenkja til artikkelen som kjelde.
// Løysingsforslag og fasitar blir tekne vekk.
// Dokumentasjon: https://api.ndla.no/
import { fileURLToPath } from "node:url";
import { avkod, rein, tilTekst, del, lagBit, skriv, MAKS } from "./tekst.mjs";

const FAG = { // id-ane står i https://api.ndla.no/taxonomy/v1/nodes?nodeType=SUBJECT&language=nn
  "Vg1 Teknologiforståing": "urn:subject:1:81b3892a-78e7-4e43-bc31-fd5f8a5090e7",
  "Vg2 Driftsstøtte": "urn:subject:26f1cd12-4242-486d-be22-75c3750a52a2",
  "Vg2 Brukarstøtte": "urn:subject:f41eadfa-0749-4ab4-bc17-a500adad38b8",
  "Vg2 Utvikling": "urn:subject:5e53694a-c8eb-4871-8558-71523941c28e",
};
const API = "https://api.ndla.no/";
const OPEN = /^(CC-BY(-SA)?-\d|CC0|PD)/;

async function hent(sti) {
  for (let i = 1; ; i++) {
    const svar = await fetch(API + sti, { headers: { "User-Agent": "imstord.no hjelpar-indeks" } }).catch(() => null);
    if (svar?.ok) return svar.json();
    if (svar?.status === 404) return null; // upublisert artikkel
    if (i === 4) throw new Error(`NDLA svarar ikkje (${svar?.status ?? "nettverk"}): ${sti}`);
    await new Promise((r) => setTimeout(r, 2000 * i));
  }
}

// Koden ligg i ein attributt og er ofte koda to gonger (&amp;quot;)
const kode = (s) => avkod(avkod(s)).replace(/&/g, "&amp;").replace(/</g, "&lt;");

// Taggane til NDLA → vanleg HTML, og vekk med fasitane
function rydd(html) {
  html = html
    .replace(/<ndlaembed\b[^>]*data-resource="code-block"[^>]*>/g, (t) => `<pre>${kode(t.match(/data-code-content="([^"]*)"/)?.[1] ?? "")}</pre>`)
    .replace(/<\/?ndlaembed\b[^>]*>/g, ""); // content-link og concept har teksten mellom taggane
  for (let forre = ""; forre !== html;) { // innarst først, for nokre ligg inni kvarandre
    forre = html;
    html = html.replace(/<details\b[^>]*>((?:(?!<details\b)[\s\S])*?)<\/details>/g, (_, inn) => {
      const tittel = rein(inn.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/)?.[1] ?? "");
      return /løysing|løsning|fasit|^(vis )?svar|^forslag|^kommentar|programkoden|^kjelde/i.test(tittel) ? "" : `<div>${inn}</div>`;
    });
  }
  return html;
}

const artiklar = new Map(); // same artikkel kan liggje i fleire fag
for (const [fag, id] of Object.entries(FAG)) {
  const emne = await hent(`taxonomy/v1/nodes/${id}/nodes?recursive=true&language=nn`);
  const ressursar = await hent(`taxonomy/v1/nodes/${id}/resources?recursive=true&language=nn`);
  if (!emne?.length || !ressursar?.length) throw new Error(`Fann ikkje innhaldet i ${fag}`);
  for (const n of [...emne, ...ressursar]) {
    const nr = n.contentUri?.match(/^urn:article:(\d+)/)?.[1];
    if (nr && n.url && n.metadata?.visible !== false && !artiklar.has(nr)) artiklar.set(nr, { fag, url: "https://ndla.no/nn" + n.url });
  }
}

const bitar = new Map(), talFag = {};
let strenge = 0;
const nummer = [...artiklar.keys()];
for (let i = 0; i < nummer.length; i += 6) {
  const svar = await Promise.all(nummer.slice(i, i + 6).map((nr) => hent(`article-api/v2/articles/${nr}?language=nn&fallback=true`)));
  svar.forEach((a, n) => {
    if (!a || a.availability !== "everyone") return;
    if (!OPEN.test(a.copyright?.license?.license ?? "")) { strenge++; return; }
    const { fag, url } = artiklar.get(nummer[i + n]);
    const tittel = "NDLA: " + avkod(a.title.title).trim();
    talFag[fag] = (talFag[fag] ?? 0) + 1;
    // Korte avsnitt blir slegne saman til bitar på opptil MAKS teikn
    const delar = [a.introduction?.introduction ?? "", ...("\n" + tilTekst(rydd(a.content.content))).split("\n\u0001").map((d) => d.replace(/^\d /, "").trim()).filter((d) => !/^(løysingsforslag|fasit)/i.test(d))].filter(Boolean);
    const pakkar = [];
    for (const d of delar) {
      if (pakkar.length && pakkar.at(-1).length + d.length < MAKS) pakkar[pakkar.length - 1] += "\n" + d;
      else pakkar.push(d);
    }
    for (const t of pakkar.flatMap(del)) {
      if (t.replace(/[^\p{L}]/gu, "").length < 60) continue;
      const b = lagBit(url, tittel, fag, t);
      bitar.set(b.hash, b);
    }
  });
}
if (bitar.size < 300) throw new Error(`Berre ${bitar.size} bitar – noko er gale, så eg skriv ikkje over fila`);
const ut = [...bitar.values()].sort((a, b) => a.side < b.side ? -1 : a.side > b.side ? 1 : 0); // fast rekkjefølgje gjev små endringar i Git
skriv(fileURLToPath(new URL("../ndla-indeks.json", import.meta.url)), ut);
console.log(`${ut.length} bitar, ${ut.reduce((n, b) => n + b.tekst.length, 0)} teikn. Artiklar: ${JSON.stringify(talFag)}. Hoppa over ${strenge} med streng lisens.`);
