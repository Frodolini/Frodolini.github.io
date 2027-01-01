// Hjelparen: boble nede i høgre hjørne på alle sidene, med chat mot edge-funksjonen «hjelpar».
// Legg til på ei side:  <script src="hjelpar.js" defer></script>
// Alt ligg i eit shadow-tre, så CSS-en til sida og til hjelparen ikkje påverkar kvarandre.
(() => {
  "use strict";
  if (window.top !== window || document.getElementById("imstord-hjelpar")) return;
  const FUNKSJON_URL = "https://jweqcrfxcfwknthwafiy.supabase.co/functions/v1/hjelpar";
  const LAGER = "imstord-hjelpar"; // sessionStorage: samtalen blir borte når fana blir lukka
  const SIDE = (location.pathname.split("/").pop() || "").replace(/^index\.html$/, "");
  const START = ["Kvar kan eg øve på VLAN?", "Kva er DHCP?", "Kva bør eg byrje med på Vg1?"];

  const vert = document.createElement("div");
  vert.id = "imstord-hjelpar";
  const rot = vert.attachShadow({ mode: "open" });
  rot.innerHTML = `
<style>
  :host { all: initial; }
  * { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
  [hidden] { display: none !important; }
  button { font: inherit; cursor: pointer; }
  :focus-visible { outline: 3px solid #ffb300; outline-offset: 2px; }
  .boble {
    position: fixed; right: max(16px, env(safe-area-inset-right)); bottom: max(16px, env(safe-area-inset-bottom)); z-index: 2147483000;
    width: 56px; height: 56px; padding: 0; border: 2px solid #fff; border-radius: 50%; background: #2e7d32; color: #fff;
    box-shadow: 0 3px 12px rgba(0,0,0,.35); display: grid; place-items: center;
  }
  .boble:hover { background: #1b5e20; }
  .vindauge {
    position: fixed; right: max(16px, env(safe-area-inset-right)); bottom: max(16px, env(safe-area-inset-bottom)); z-index: 2147483000;
    width: min(380px, calc(100vw - 32px)); height: min(560px, calc(100dvh - 32px)); display: flex; flex-direction: column; overflow: hidden;
    background: #f4f6f4; color: #1d1d1d; border: 1px solid #b7c2b7; border-radius: 12px; box-shadow: 0 8px 32px rgba(0,0,0,.35);
    font-size: 15px; line-height: 1.5; animation: opp .18s ease-out;
  }
  @keyframes opp { from { transform: translateY(16px); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .vindauge { animation: none; } }
  .topp { display: flex; align-items: center; gap: 4px; background: #2e7d32; color: #fff; padding: 6px 6px 6px 16px; }
  .topp h2 { flex: 1; margin: 0; font-size: 17px; font-weight: 600; }
  .topp button { min-width: 44px; height: 44px; padding: 0 10px; background: none; border: 0; border-radius: 6px; color: #fff; font-size: 14px; }
  .topp button:hover { background: #1b5e20; }
  .logg { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 14px; }
  .m { max-width: 88%; margin: 0 0 10px; padding: 9px 13px; border-radius: 12px; overflow-wrap: anywhere; }
  .ki { background: #fff; border: 1px solid #d5ddd5; }
  .du { margin-left: auto; width: fit-content; background: #2e7d32; color: #fff; white-space: pre-wrap; }
  .feil { background: #fdecea; border: 1px solid #f0b8b2; color: #8c1d13; }
  .m p { margin: 0 0 8px; } .m ul { margin: 0 0 8px; padding-left: 20px; } .m > :last-child { margin-bottom: 0; }
  .m code { font-family: ui-monospace, Consolas, monospace; font-size: .92em; background: #e8efe8; padding: 1px 4px; border-radius: 4px; }
  .m a { color: #1b5e20; }
  .les { border-top: 1px solid #d5ddd5; padding-top: 7px; font-size: 14px; }
  .les a { display: block; padding: 3px 0; } .les small { color: #5a635a; } .les small a { display: inline; }
  .forslag { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  .forslag button { min-height: 40px; padding: 6px 14px; text-align: left; background: #fff; color: #1b5e20; border: 1px solid #2e7d32; border-radius: 20px; }
  .forslag button:hover { background: #e8f2e8; }
  form { display: flex; gap: 8px; padding: 10px 12px 6px; background: #fff; border-top: 1px solid #d5ddd5; }
  input { flex: 1; min-width: 0; height: 44px; padding: 0 12px; font-size: 16px; color: #1d1d1d; background: #fff; border: 1px solid #8a978a; border-radius: 6px; }
  form button { height: 44px; padding: 0 16px; font-weight: 600; color: #fff; background: #2e7d32; border: 0; border-radius: 6px; }
  form button:hover { background: #1b5e20; } form button:disabled { opacity: .6; cursor: wait; }
  .merk { margin: 0; padding: 0 12px 9px; background: #fff; color: #5a635a; font-size: 12px; line-height: 1.4; }
  .merk a { color: #1b5e20; }
  @media print { .boble, .vindauge { display: none; } }
</style>
<button class="boble" type="button" aria-label="Spør hjelparen" title="Spør hjelparen">
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    <path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01" stroke-width="2.6"/></svg>
</button>
<section class="vindauge" role="dialog" aria-labelledby="t" hidden>
  <div class="topp"><h2 id="t">Hjelparen</h2><button type="button" class="ny">Ny samtale</button><button type="button" class="lukk" aria-label="Lukk">✕</button></div>
  <div class="logg" role="log" aria-live="polite" tabindex="0" aria-label="Samtale"></div>
  <form><input maxlength="400" placeholder="Spør om noko på sida" aria-label="Spørsmål" autocomplete="off" enterkeyhint="send"><button>Spør</button></form>
  <p class="merk">KI kan ta feil. Ikkje skriv personopplysningar. <a href="https://imstord.no/personvern.html">Personvern</a></p>
</section>`;
  const $ = (s) => rot.querySelector(s);
  const boble = $(".boble"), vindauge = $(".vindauge"), logg = $(".logg"), skjema = $("form"), felt = $("input"), knapp = $("form button");

  let samtale = [], open = false, omgang = 0;
  try { const l = JSON.parse(sessionStorage.getItem(LAGER)); samtale = l.samtale; open = l.open; } catch { /* ny fane eller privat vindauge */ }
  if (!Array.isArray(samtale)) samtale = [];
  const lagre = () => { try { sessionStorage.setItem(LAGER, JSON.stringify({ samtale: samtale.slice(-20), open })); } catch { /* går fint utan */ } };

  const el = (tag, klasse, tekst) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (tekst) e.textContent = tekst; return e; };
  const lenkje = (tekst, url) => { const a = el("a", "", tekst); a.href = url; if (!url.startsWith("https://imstord.no/")) { a.target = "_blank"; a.rel = "noopener"; } return a; };

  // Enkel markdown → DOM. Ingen innerHTML, så svaret kan aldri bli til kode i sida.
  function linje(mor, tekst) {
    for (const d of tekst.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https:\/\/[^)\s]+\))/)) {
      const l = d.match(/^\[([^\]]+)\]\((.+)\)$/);
      if (l) mor.append(lenkje(l[1], l[2]));
      else if (/^\*\*.+\*\*$/.test(d)) mor.append(el("strong", "", d.slice(2, -2)));
      else if (/^`.+`$/.test(d)) mor.append(el("code", "", d.slice(1, -1)));
      else mor.append(d);
    }
  }
  function visKi(m) {
    const b = el("div", "m ki");
    let liste = null;
    for (const l of m.tekst.split("\n").map((x) => x.trim()).filter(Boolean)) {
      const punkt = l.match(/^(?:[-*•]|\d+\.)\s+(.*)$/);
      if (punkt) { if (!liste) b.append(liste = el("ul")); const li = el("li"); linje(li, punkt[1]); liste.append(li); }
      else { liste = null; const p = el("p"); linje(p, l); b.append(p); }
    }
    if (m.kjelder?.length) { const k = el("div", "les", "Les meir her:"); m.kjelder.forEach((x) => k.append(lenkje(x.tittel, x.url)));
      if (m.kjelder.some((x) => x.url.startsWith("https://ndla.no/"))) { const c = el("small", "", "Stoff frå NDLA: "); c.append(lenkje("CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/deed.no")); k.append(c); }
      b.append(k); }
    logg.append(b);
    return b;
  }
  function teikn() {
    logg.replaceChildren();
    visKi({ tekst: "Hei! Eg kjenner innhaldet på imstord.no og IT-artiklane frå NDLA. Kva lurer du på?" });
    if (!samtale.length) {
      const f = el("div", "forslag");
      START.forEach((s) => { const k = el("button", "", s); k.type = "button"; k.onclick = () => spor(s); f.append(k); });
      logg.append(f);
    }
    for (const m of samtale) m.rolle === "ki" ? visKi(m) : logg.append(el("div", "m du", m.tekst));
    logg.scrollTop = logg.scrollHeight;
  }

  async function spor(tekst) {
    tekst = tekst.trim();
    if (!tekst || knapp.disabled) return;
    const no = omgang, tidlegare = samtale.slice(-4).map(({ rolle, tekst }) => ({ rolle, tekst }));
    samtale.push({ rolle: "du", tekst });
    felt.value = ""; teikn();
    knapp.disabled = true;
    const vent = el("div", "m ki", "Leitar på sida …");
    logg.append(vent); logg.scrollTop = logg.scrollHeight;
    const styr = new AbortController(), klokke = setTimeout(() => styr.abort(), 45000);
    try {
      let svar, data;
      try {
        svar = await fetch(FUNKSJON_URL, { method: "POST", signal: styr.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sporsmal: tekst, side: SIDE, tidlegare }) });
        data = await svar.json();
      } catch { throw new Error(styr.signal.aborted ? "Hjelparen brukte for lang tid. Prøv ein gong til." : "Fekk ikkje kontakt med hjelparen. Sjekk nettet og prøv igjen."); }
      if (!svar.ok) throw new Error(data.error || "Hjelparen svarar ikkje no. Prøv igjen om litt.");
      if (no !== omgang) return;
      samtale.push({ rolle: "ki", tekst: data.svar, kjelder: data.kjelder });
      vent.remove();
      const b = visKi(samtale.at(-1));
      logg.scrollTop = b.offsetTop - logg.offsetTop - 60; // vis starten av lange svar
    } catch (e) {
      if (no !== omgang) return;
      samtale.pop(); felt.value = tekst; // så det er lett å prøve igjen
      vent.className = "m feil"; vent.textContent = e.message;
      logg.scrollTop = logg.scrollHeight;
    } finally {
      clearTimeout(klokke);
      if (no === omgang) knapp.disabled = false;
      lagre();
    }
  }
  function vis(opna, flyttFokus = true) {
    open = opna; vindauge.hidden = !opna; boble.hidden = opna; lagre();
    if (opna) { teikn(); if (flyttFokus) felt.focus(); } else if (flyttFokus) boble.focus();
  }

  boble.onclick = () => vis(true);
  $(".lukk").onclick = () => vis(false);
  $(".ny").onclick = () => { omgang++; knapp.disabled = false; samtale = []; teikn(); lagre(); felt.focus(); };
  skjema.onsubmit = (e) => { e.preventDefault(); spor(felt.value); };
  // Spela og søkefeltet på framsida lyttar på tastane. Dei skal ikkje reagere når du skriv her.
  for (const t of ["keydown", "keyup", "keypress"]) {
    vert.addEventListener(t, (e) => { e.stopPropagation(); if (t === "keydown" && e.key === "Escape" && open) vis(false); });
  }
  document.body.append(vert);
  // På mobil: luft nedst, så siste knappen på sida kan rullast fram frå under bobla
  if (innerWidth < 700 && document.documentElement.scrollHeight > innerHeight + 4) {
    document.body.style.paddingBottom = parseFloat(getComputedStyle(document.body).paddingBottom) + 76 + "px";
  }
  if (open && matchMedia("(min-width: 700px)").matches) vis(true, false);
})();
