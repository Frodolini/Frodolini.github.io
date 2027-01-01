// Felles for lag-hjelpar-indeks.mjs og lag-ndla-indeks.mjs: HTML → tekst → bitar
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

export const MAKS = 1200; // teikn per bit

const TEIKN = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", laquo: "«", raquo: "»",
  hellip: "…", rarr: "→", larr: "←", uarr: "↑", darr: "↓", times: "×", middot: "·", deg: "°", aring: "å", oslash: "ø", aelig: "æ",
  Aring: "Å", Oslash: "Ø", AElig: "Æ", eacute: "é", shy: "", bull: "•", copy: "©", minus: "−", le: "≤", ge: "≥", ne: "≠" };
export const avkod = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (alt, k) =>
  k[0] === "#" ? String.fromCodePoint(/^#x/i.test(k) ? parseInt(k.slice(2), 16) : Number(k.slice(1))) : (TEIKN[k] ?? alt));
export const rein = (s) => avkod(s.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();

// HTML → rein tekst. Overskrifter blir til «\u0001nivå tittel», så vi kan dele på dei etterpå.
export function tilTekst(html) {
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
export function del(tekst) {
  const ut = [];
  let bit = "";
  for (const linje of tekst.split("\n").flatMap((l) => l.length > MAKS ? l.match(new RegExp(`.{1,${MAKS}}(?:\\s|$)|.{1,${MAKS}}`, "g")) : [l])) {
    if (bit && bit.length + linje.length > MAKS) { ut.push(bit); bit = ""; }
    bit += (bit ? "\n" : "") + linje;
  }
  if (bit) ut.push(bit);
  return ut;
}

// hash er fingeravtrykket hjelparen brukar for å sjå kva som er nytt eller endra
export function lagBit(side, tittel, overskrift, tekst) {
  const rad = { side, tittel, overskrift, tekst };
  return { hash: createHash("sha256").update(JSON.stringify(rad)).digest("hex").slice(0, 24), ...rad };
}

export const skriv = (fil, bitar) => writeFileSync(fil, "[\n" + bitar.map((b) => JSON.stringify(b)).join(",\n") + "\n]\n");
