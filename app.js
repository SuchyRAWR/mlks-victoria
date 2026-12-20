(() => {
const D = window.DANE;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const fmtDate = d => new Date(d + "T12:00").toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" });

/* ---------- treści z dane.js ---------- */
const K = D.kontakt;
$("#year").textContent = new Date().getFullYear();
["#fbLink", "#fbLink2"].forEach(s => $(s).href = K.facebook);
$("#sponsorMail").href = `mailto:${K.email}?subject=${encodeURIComponent("Sponsoring MLKS Victoria")}`;
$("#map").src = `https://www.google.com/maps?q=${encodeURIComponent(K.mapa)}&output=embed`;
$("#contactList").innerHTML = `
  <li><span>📍</span>${esc(K.adres)}</li>
  <li><span>📞</span><a href="tel:${esc(K.telefon.replace(/\s/g, ""))}">${esc(K.telefon)}</a></li>
  <li><span>✉️</span><a href="mailto:${esc(K.email)}">${esc(K.email)}</a></li>`;

$("#schedule").innerHTML = D.treningi.map(t => `
  <div class="slot reveal tilt"><h3>${esc(t.grupa)}</h3><div class="when">${esc(t.dni)}</div>
  <div class="time">${esc(t.godz)}</div><p>${esc(t.opis)}</p></div>`).join("");
$("#grupaSel").innerHTML = D.treningi.map(t => `<option>${esc(t.grupa)}</option>`).join("");

/* ---------- dane z ligi DOZTS (liga.js, generowany przez aktualizuj_lige.py) ---------- */
const LG = window.LIGA || { druzyny: [], zawodnicy: [] };
const ours = n => /Victoria Jelcz-Laskowice/.test(n);
const short = n => n.replace("MLKS Victoria Jelcz-Laskowice", "Victoria");
// serwis ligi zapisuje kolejkę jako "runda/kolejka", np. "1/9"
const kol = k => { const [r, n] = String(k).split("/"); return n ? `${n}. kolejka (${r}. runda)` : `kolejka ${k}`; };
const roman = n => ["I", "II", "III", "IV", "V"][+(n.match(/ (\d)$/) || [0, 1])[1] - 1];
const score = m => { const [h, a] = m.wynik.split(":").map(Number), home = ours(m.dom); return { our: home ? h : a, their: home ? a : h, opp: home ? m.gosc : m.dom }; };
const verb = (o, t) => o > t ? "wygrywa" : o < t ? "przegrywa" : "remisuje";
const REL = LG.relacje || {};
const won = p => +p.wynik[0] > +p.wynik[2];
/* relacja z meczu: kto ile wygrał + lista pojedynków (dane z pojedynków naszych zawodników w serwisie DOZTS) */
const report = m => {
  const r = REL[m.id];
  if (!r) return "";
  const tally = {};
  r.poj.filter(won).forEach(p => p.nasi.forEach(n => { const t = tally[n] ||= { s: 0, d: 0 }; t[p.nasi.length > 1 ? "d" : "s"]++; }));
  const best = Object.entries(tally).sort((a, b) => b[1].s - a[1].s || b[1].d - a[1].d)
    .map(([n, t]) => `${n} ${t.s}${t.d ? ` + ${t.d} w deblu` : ""}`).join(", ");
  const lines = r.poj.map(p => `${won(p) ? "✔" : "✖"} ${p.nasi.join(" / ")} – ${p.rywale.join(" / ")}  ${p.wynik}${p.sety ? ` (${p.sety})` : ""}`);
  return `${best ? `Wygrane pojedynki: ${best}.\n\n` : ""}Pojedynki:\n${lines.join("\n")}\n\n`;
};
const bestOf = m => { // najlepsi zawodnicy meczu: [nazwisko, wygrane single, wygrane deble]
  const r = REL[m.id]; if (!r) return [];
  const t = {}; r.poj.filter(won).forEach(p => p.nasi.forEach(n => { const x = t[n] ||= [0, 0]; x[p.nasi.length > 1 ? 1 : 0]++; }));
  return Object.entries(t).sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1]).slice(0, 3).map(([n, [sw, dw]]) => [n, sw, dw]);
};
const autoNews = LG.druzyny.flatMap(t => t.mecze.filter(m => m.wynik).map(m => {
  const { our, their, opp } = score(m);
  return { data: m.termin.slice(0, 10), kategoria: "Rozgrywki", tytul: `${short(t.nazwa)} ${verb(our, their)} ${our}:${their} z ${opp}`,
    tresc: `${t.liga}, ${kol(m.kolejka)} (${m.termin}).\n${m.dom} – ${m.gosc}: ${m.wynik}.\n\n${report(m)}Wynik z serwisu ligowego DOZTS.`,
    grafika: { team: short(t.nazwa), opp, our, their, liga: t.liga, kolejka: m.kolejka, data: m.termin.slice(0, 10), best: bestOf(m) } };
})).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 6);

let news = [];
const renderNews = (extra = []) => {
  news = [...extra, ...D.aktualnosci, ...autoNews].sort((a, b) => b.data.localeCompare(a.data));
  const f = $(".news .chip.is-on")?.dataset.f || "*";
  $("#newsGrid").innerHTML = news.map((n, i) => `
  <div class="card reveal${extra.length ? " is-in" : ""}${f !== "*" && n.kategoria !== f ? " is-hidden" : ""}" data-cat="${esc(n.kategoria)}" data-i="${i}" tabindex="0" role="button" aria-label="Czytaj: ${esc(n.tytul)}">
    <span class="card__tag card__tag--${esc(n.kategoria)}">${esc(n.kategoria)}</span>
    <time datetime="${esc(n.data)}">${fmtDate(n.data)}</time>
    <h3>${esc(n.tytul)}</h3><p>${esc(n.tresc)}</p><span class="card__more">Czytaj dalej →</span>
  </div>`).join("");
};
renderNews();
/* CSV opublikowanego arkusza Google: "data,kategoria,tytul,tresc"; pola w cudzysłowach mogą mieć przecinki i nowe linie */
const parseCSV = t => {
  const rows = [[]]; let f = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ",") { rows.at(-1).push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; rows.at(-1).push(f); f = ""; rows.push([]); }
    else f += c;
  }
  rows.at(-1).push(f);
  return rows.filter(r => r.some(x => x.trim()));
};
if (D.aktualnosciArkusz) fetch(D.aktualnosciArkusz).then(r => r.ok ? r.text() : Promise.reject(r.status)).then(t => {
  const [head, ...rows] = parseCSV(t), col = k => head.findIndex(h => h.trim().toLowerCase() === k);
  const [cd, ck, ct, cr] = ["data", "kategoria", "tytul", "tresc"].map(col);
  const extra = rows.map(r => ({ data: (r[cd] || "").trim(), kategoria: /rozgr/i.test(r[ck] || "") ? "Rozgrywki" : "Ogłoszenie", tytul: (r[ct] || "").trim(), tresc: (r[cr] || "").trim() }))
    .filter(n => /^\d{4}-\d{2}-\d{2}$/.test(n.data) && n.tytul);
  if (extra.length) renderNews(extra);
}).catch(err => console.warn("Arkusz aktualności niedostępny:", err));

const pct = st => { const n = st ? st.s[0] + st.s[1] : 0; return n ? st.s[0] / n : -1; };
const people = [...D.czlonkowie, ...LG.zawodnicy.map(z => ({ imie: z.imie, rola: z.plec === "K" ? "Zawodniczka" : "Zawodnik", opis: z.druzyny.map(d => `Drużyna ${roman(d)}`).join(" · "), st: z.staty }))];
const statHtml = st => {
  if (!st || !(st.s[0] + st.s[1] + st.d[0] + st.d[1])) return "";
  const p = pct(st);
  return `<div class="pstat">
    <div class="pstat__row"><span>Single</span><b>${st.s[0]}–${st.s[1]}</b><span>Debel</span><b>${st.d[0]}–${st.d[1]}</b><span>Sety</span><b>${st.sety[0]}:${st.sety[1]}</b></div>
    ${p >= 0 ? `<div class="pstat__bar" title="Skuteczność w singlu"><i style="width:${Math.round(p * 100)}%"></i><em>${Math.round(p * 100)}%</em></div>` : ""}
    ${st.forma ? `<div class="pstat__form" aria-label="Forma: ostatnie gry pojedyncze">${[...st.forma].map(f => `<i class="f-${f}">${f}</i>`).join("")}</div>` : ""}
  </div>`;
};
const renderPeople = list => $("#membersGrid").innerHTML = list.map(m => {
  const ini = m.imie.split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const click = m.st && (m.st.s[0] + m.st.s[1] + m.st.d[0] + m.st.d[1]) ? ` data-name="${esc(m.imie)}" role="button" tabindex="0"` : "";
  return `<div class="member tilt${click ? " is-link" : ""}"${click}><div class="avatar">${m.zdjecie ? `<img src="${esc(m.zdjecie)}" alt="${esc(m.imie)}">` : esc(ini)}</div>
    <span class="role">${esc(m.rola)}</span><h3>${esc(m.imie)}</h3><p>${esc(m.opis)}</p>${statHtml(m.st)}${click ? `<span class="member__more">Profil i pojedynki →</span>` : ""}</div>`;
}).join("");
renderPeople(people);
if (people.some(m => m.st && m.st.s[0] + m.st.s[1])) {
  const sorts = { az: () => people, win: () => [...people].sort((a, b) => (b.st ? b.st.s[0] : -1) - (a.st ? a.st.s[0] : -1)), pct: () => [...people].sort((a, b) => pct(b.st) - pct(a.st)) };
  const ms = $("#memberSort"); ms.hidden = false;
  ms.addEventListener("click", e => { const b = e.target.closest("[data-sort]"); if (!b) return; $$(".chip", ms).forEach(c => c.classList.toggle("is-active", c === b)); renderPeople(sorts[b.dataset.sort]()); });
  // liderzy sezonu: najwięcej wygranych singli (przy remisie lepsza skuteczność)
  const top = people.filter(m => m.st && m.st.s[0]).sort((a, b) => b.st.s[0] - a.st.s[0] || pct(b.st) - pct(a.st)).slice(0, 3);
  const L = $("#leaders"); L.hidden = false;
  L.innerHTML = `<p class="leaders__title">Liderzy sezonu · wygrane single</p>` + top.map((m, i) =>
    `<div class="leader leader--${i + 1}" data-name="${esc(m.imie)}" role="button" tabindex="0"><span class="leader__pos">${i + 1}</span><div><b>${esc(m.imie)}</b><small>${esc(m.opis)}</small></div><strong>${m.st.s[0]}<small>/${m.st.s[0] + m.st.s[1]}</small></strong></div>`).join("");
}
/* zawodnik miesiąca: ostatni miesiąc z rozegranymi pojedynkami; 2 pkt za wygrany singiel, 1 za debel */
{
  const MONTHS = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];
  const month = LG.zawodnicy.flatMap(z => Object.keys(z.staty?.mies || {})).sort().at(-1);
  const cand = month ? people.filter(m => m.st?.mies?.[month]).map(m => {
    const [sw, sl, dw, dl] = m.st.mies[month];
    return { m, sw, sl, dw, dl, pts: 2 * sw + dw, pc: (sw + dw) / (sw + sl + dw + dl) };
  }).filter(c => c.sw + c.dw >= 2).sort((a, b) => b.pts - a.pts || b.pc - a.pc) : [];
  if (cand.length) {
    const { m, sw, sl, dw, dl, pc } = cand[0], [y, mo] = month.split("-");
    const ini = m.imie.split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
    const P = $("#potm"); P.hidden = false;
    P.dataset.name = m.imie; P.setAttribute("role", "button"); P.tabIndex = 0;
    P.innerHTML = `<div class="potm__badge">🏆</div><div class="avatar">${esc(ini)}</div>
      <div class="potm__txt"><p class="potm__k">Zawodnik miesiąca · ${MONTHS[+mo - 1]} ${y}</p><h3>${esc(m.imie)}</h3><p>${esc(m.opis)}</p></div>
      <dl class="potm__nums"><div><dt>Single</dt><dd>${sw}–${sl}</dd></div><div><dt>Debel</dt><dd>${dw}–${dl}</dd></div><div><dt>Skuteczność</dt><dd>${Math.round(pc * 100)}%</dd></div></dl>`;
  }
}
/* historia: oś sezonów; wysokość słupka = poziom ligi (II liga najwyżej) */
{
  const lvl = l => ({ II: 6, III: 5, IV: 4, V: 3, VI: 2, VII: 1 })[(l.match(/^([IVX]+) liga/) || [])[1]] || 1;
  const now = { sezon: LG.druzyny.length ? "teraz" : "", druzyny: LG.druzyny.map(t => ({ nr: roman(t.nazwa), liga: t.liga, m: (t.tabela.find(r => ours(r.druzyna) && r.druzyna === t.nazwa) || {}).miejsce || "", live: true })) };
  const y0 = +(LG.druzyny[0]?.mecze[0]?.termin || "").slice(0, 4), cur = y0 ? `${y0}/${String(y0 + 1).slice(2)}` : "";
  const seasons = [...(now.druzyny.length ? [now] : []), ...(D.historia || [])];
  $("#timeline").innerHTML = seasons.map(s => `<li class="season reveal${s.druzyny.some(d => lvl(d.liga) === 6) ? " season--top" : ""}">
    <h3>${s.sezon === "teraz" ? `${esc(cur)} <small>trwa</small>` : esc(s.sezon)}</h3>
    <div class="season__bars">${s.druzyny.map(d => `<div class="bar" style="--h:${lvl(d.liga)}" title="${esc(d.liga)}">
      <span class="bar__fill">${d.m ? `<b>${esc(d.m)}.</b>` : ""}</span></div>`).join("")}</div>
    <ul>${s.druzyny.map(d => `<li><b>${esc(d.nr)}</b> ${esc(d.liga)}${d.m ? ` · ${esc(d.m)}. miejsce${d.live ? " (obecnie)" : ""}` : ""}</li>`).join("")}</ul>
  </li>`).join("");
}
const stats = $$(".stat");
if (LG.zawodnicy.length) {
  [[LG.zawodnicy.length, "zawodników w lidze"], [LG.druzyny.length, "drużyny w rozgrywkach"]].forEach(([n, l], i) => { $("b", stats[i]).dataset.count = n; $("span", stats[i]).textContent = l; });
}

/* najbliższa kolejka: wszystkie mecze z dnia najbliższego meczu + odliczanie */
const upcoming = LG.druzyny.flatMap(t => t.mecze.filter(m => !m.wynik).map(m => ({ ...m, t: new Date(m.termin.replace(" ", "T")) })))
  .filter(m => m.t > Date.now() - 3 * 36e5).sort((a, b) => a.t - b.t);
if (upcoming.length) {
  const day = upcoming[0].termin.slice(0, 10), list = upcoming.filter(m => m.termin.startsWith(day)), nm = $("#nextMatch");
  const when = upcoming[0].t.toLocaleDateString("pl-PL", { weekday: "long", day: "numeric", month: "long" });
  nm.innerHTML = `<span class="nextmatch__head"><b>Najbliższe mecze</b> · ${esc(when)} <i class="nextmatch__cd"></i></span>` +
    list.map(m => `<span class="nextmatch__row"><time>${esc(m.termin.slice(11))}</time>${esc(short(m.dom))} <em>vs</em> ${esc(short(m.gosc))}</span>`).join("");
  nm.hidden = false;
  const cd = $(".nextmatch__cd", nm), tick = () => {
    const s = Math.max(0, (upcoming[0].t - Date.now()) / 1e3), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), mi = Math.floor(s % 3600 / 60);
    cd.textContent = s ? `za ${d ? d + " d " : ""}${h} h ${mi} min` : "trwa!";
  };
  tick(); setInterval(tick, 3e4);
}

function showTeam(i) {
  const t = LG.druzyny[i]; if (!t) return;
  $$("#teamTabs .chip").forEach((c, k) => { c.classList.toggle("is-on", k === i); c.setAttribute("aria-selected", k === i); });
  $("#leagueName").textContent = `${t.liga} · ${short(t.nazwa)}`;
  $("#tableBody").innerHTML = t.tabela.map((r, k) => `
    <tr class="${ours(r.druzyna) ? "is-ours" : ""}" style="transition-delay:${k * 50}ms"><td>${esc(r.miejsce)}</td><td class="l">${esc(r.druzyna)}</td>
    <td>${esc(r.m)}</td><td>${esc(r.w)}</td><td>${esc(r.r)}</td><td>${esc(r.p)}</td><td>${esc(r.gry)}</td><td>${esc(r.sety)}</td><td class="pkt">${esc(r.pkt)}</td></tr>`).join("");
  $("#matches").innerHTML = t.mecze.map(m => {
    let badge = `<span class="res res--next">${esc(m.termin.slice(11))}</span>`;
    if (m.wynik) { const { our, their } = score(m); badge = `<span class="res res--${our > their ? "w" : our < their ? "l" : "d"}">${esc(m.wynik)}</span>`; }
    return `<li class="${m.wynik ? "" : "is-next"}"><time>${fmtDate(m.termin.slice(0, 10))}</time>
      <span class="teams"><b class="${ours(m.dom) ? "us" : ""}">${esc(short(m.dom))}</b> – <b class="${ours(m.gosc) ? "us" : ""}">${esc(short(m.gosc))}</b></span>${badge}</li>`;
  }).join("");
  $(".table__wrap").classList.add("is-in");
}
if (LG.druzyny.length) {
  $("#teamTabs").innerHTML = LG.druzyny.map((t, i) => `<button class="chip" role="tab" data-team="${i}">${esc(short(t.nazwa))} · ${esc(t.liga.split(" ").slice(0, 2).join(" "))}</button>`).join("");
  $("#teamTabs").addEventListener("click", e => { const b = e.target.closest("[data-team]"); if (b) showTeam(+b.dataset.team); });
  showTeam(0);
  const ics = new URL("kalendarz.ics", location.href);
  $("#calApple").href = "webcal://" + ics.host + ics.pathname;
  $("#calGoogle").href = "https://calendar.google.com/calendar/render?cid=" + encodeURIComponent("webcal://" + ics.host + ics.pathname);
  $("#ligaSource").innerHTML = `Dane: <a href="${esc(LG.zrodlo)}" target="_blank" rel="noopener">serwis ligowy DOZTS</a> · aktualizacja ${esc(LG.aktualizacja)}`;
}

$("#sponsorsGrid").innerHTML = D.sponsorzy.map(s => {
  const inner = s.logo ? `<img src="${esc(s.logo)}" alt="${esc(s.nazwa)}">` : esc(s.nazwa);
  return s.link ? `<a class="sponsor reveal" href="${esc(s.link)}" target="_blank" rel="noopener">${inner}</a>` : `<div class="sponsor reveal">${inner}</div>`;
}).join("");

/* ---------- wesprzyj: lista potrzeb dla osób prywatnych ---------- */
const W = D.wesprzyj || { potrzeby: [], dziekujemy: [] };
const ICON = {
  stol: '<path d="M4 20h40M8 20v16M40 20v16M24 14v6M14 20l-2 16M34 20l2 16"/><circle cx="34" cy="10" r="3"/>',
  pilki: '<circle cx="18" cy="26" r="10"/><circle cx="32" cy="16" r="7"/><path d="M11 22q7 3 14 0"/>',
  rakietka: '<ellipse cx="20" cy="18" rx="12" ry="13"/><path d="M28 27l10 12"/><circle cx="38" cy="10" r="3"/>',
  koszulka: '<path d="M16 8l-10 6 4 8 5-3v21h18V19l5 3 4-8-10-6q-4 5-8 5t-8-5z"/>',
  robot: '<rect x="10" y="16" width="20" height="20" rx="4"/><path d="M20 16V9M16 36v4M24 36v4"/><circle cx="20" cy="26" r="4"/><circle cx="40" cy="20" r="3"/>'
};
const helpMail = (subj, body) => `mailto:${K.email}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
$("#needs").innerHTML = W.potrzeby.map((n, i) => {
  const p = n.cel ? Math.min(100, Math.round(100 * n.jest / n.cel)) : 0;
  const stan = n.jest > 0 ? `<b>${n.jest}</b> z ${n.cel} ${esc(n.jedn)}` : `Potrzebujemy: <b>${n.cel}</b> ${esc(n.jedn)} · bądź pierwszy!`;
  return `<article class="need reveal${n.pilne ? " need--hot" : ""}">
    ${n.pilne ? '<span class="need__tag">Najpilniejsze</span>' : ""}
    <svg class="need__ico" viewBox="0 0 48 48" aria-hidden="true">${ICON[n.typ] || ICON.pilki}</svg>
    <h4>${esc(n.tytul)}</h4><p>${esc(n.opis)}</p>
    <div class="need__bar" role="progressbar" aria-label="${esc(n.tytul)}: zebrano ${n.jest} z ${n.cel}" aria-valuemin="0" aria-valuemax="${n.cel}" aria-valuenow="${n.jest}"><i style="--p:${p}%"></i></div>
    <div class="need__stan">${stan}</div>
    <div class="need__btns"><a class="btn btn--red btn--sm" href="${esc(helpMail(`Chcę pomóc: ${n.tytul}`, `Dzień dobry,\n\nchcę pomóc w zbiórce „${n.tytul}”.\nMogę: \n\nPozdrawiam`))}">Chcę pomóc</a>
    <button type="button" class="btn btn--ghost btn--sm need__gfx" data-i="${i}" aria-label="Pobierz grafikę na Facebooka: ${esc(n.tytul)}">Grafika na FB</button></div>
  </article>`;
}).join("");
$$(".need__gfx").forEach(b => b.addEventListener("click", () => needGraphic(W.potrzeby[+b.dataset.i])));
const konto = (W.konto || "").trim();
$("#ways").innerHTML = [
  { t: "Przynieś sprzęt", d: "Nowy albo używany w dobrym stanie: piłki, rakietki, siatki, stół. Przekaż go trenerowi na treningu albo napisz, a ustalimy odbiór.", b: "Mam sprzęt", m: "Chcę przekazać sprzęt" },
  { t: "Wpłać darowiznę", d: konto ? "Przelew na konto klubu. W tytule wpisz „Darowizna” i cel, np. „na piłeczki”." : "Chcesz dorzucić się do stołu albo piłeczek? Napisz do nas, a podamy numer konta klubu.", b: konto ? "" : "Napisz do nas", m: "Chcę wpłacić darowiznę", konto },
  { t: "Daj swój czas", d: "Podwózka na mecz wyjazdowy, pomoc przy turnieju, zdjęcia z meczów, drobne naprawy. Każda para rąk się przyda.", b: "Chcę pomóc", m: "Chcę pomóc jako wolontariusz" }
].map((w, i) => `<div class="way reveal"><span class="way__nr">0${i + 1}</span><h4>${w.t}</h4><p>${w.d}</p>
  ${w.konto ? `<div class="way__acc"><code>${esc(w.konto)}</code><button type="button" class="way__copy" data-acc="${esc(w.konto.replace(/\s/g, ""))}">Kopiuj</button></div>` : ""}
  ${w.b ? `<a class="btn btn--ghost btn--sm" href="${esc(helpMail(w.m, "Dzień dobry,\n\n"))}">${w.b}</a>` : ""}</div>`).join("");
$$(".way__copy").forEach(b => b.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(b.dataset.acc); b.textContent = "Skopiowano ✓"; } catch { b.textContent = "Zaznacz i skopiuj"; }
}));
if (W.dziekujemy?.length) {
  const th = $("#thanks"); th.hidden = false;
  th.innerHTML = `<h4>Dziękujemy!</h4><ul>${W.dziekujemy.map(d => `<li><b>${esc(d.kto)}</b> · ${esc(d.co)}</li>`).join("")}</ul>`;
}

/* ---------- galeria z powiększeniem ---------- */
const GAL = D.galeria || [];
$("#galleryGrid").innerHTML = GAL.map((g, i) => `<button class="gallery__item" data-i="${i}" style="aspect-ratio:${g.w}/${g.h}" aria-label="Powiększ: ${esc(g.opis)}">
  <img src="img/galeria/${esc(g.plik)}_m.webp" width="${g.w}" height="${g.h}" alt="${esc(g.opis)}" loading="lazy" decoding="async"></button>`).join("");
const lb = $("#lightbox"), lbImg = $("img", lb), lbCap = $("figcaption", lb);
let lbI = 0, lbBack = null;
const lbShow = i => { lbI = (i + GAL.length) % GAL.length; const g = GAL[lbI]; lbImg.src = `img/galeria/${g.plik}.webp`; lbImg.alt = g.opis; lbCap.textContent = `${g.opis} · ${lbI + 1}/${GAL.length}`; };
const lbClose = () => { lb.hidden = true; document.body.style.overflow = ""; lbBack?.focus(); };
$("#galleryGrid").addEventListener("click", e => { const b = e.target.closest(".gallery__item"); if (!b) return; lbBack = b; lbShow(+b.dataset.i); lb.hidden = false; document.body.style.overflow = "hidden"; $(".lightbox__x", lb).focus(); });
lb.addEventListener("click", e => {
  if (e.target.closest(".lightbox__prev")) lbShow(lbI - 1); else if (e.target.closest(".lightbox__next")) lbShow(lbI + 1);
  else if (e.target === lb || e.target.closest(".lightbox__x")) lbClose();
});
document.addEventListener("keydown", e => { if (lb.hidden) return; if (e.key === "Escape") lbClose(); if (e.key === "ArrowLeft") lbShow(lbI - 1); if (e.key === "ArrowRight") lbShow(lbI + 1); });
let lbX = null; // przesuwanie palcem na telefonie
lb.addEventListener("touchstart", e => lbX = e.touches[0].clientX, { passive: true });
lb.addEventListener("touchend", e => { if (lbX === null) return; const dx = e.changedTouches[0].clientX - lbX; if (Math.abs(dx) > 50) lbShow(lbI + (dx < 0 ? 1 : -1)); lbX = null; });

/* ---------- filtry, zakładki, modal ---------- */
$$(".news .chip").forEach(b => b.onclick = () => {
  $$(".news .chip").forEach(x => x.classList.toggle("is-on", x === b));
  $$("#newsGrid .card").forEach(c => c.classList.toggle("is-hidden", b.dataset.f !== "*" && c.dataset.cat !== b.dataset.f));
});
$$("[data-tab]").forEach(b => b.onclick = () => {
  $$("[data-tab]").forEach(x => { x.classList.toggle("is-on", x === b); x.setAttribute("aria-selected", x === b); });
  $$("[data-panel]").forEach(p => {
    p.classList.toggle("is-on", p.dataset.panel === b.dataset.tab);
    $$(".reveal", p).forEach(r => r.classList.add("is-in"));
  });
});
const modal = $("#modal");
let lastFocus;
const openNews = i => {
  const n = news[i]; lastFocus = document.activeElement;
  $(".modal__meta", modal).textContent = `${n.kategoria} · ${fmtDate(n.data)}`;
  $("#modalTitle").textContent = n.tytul;
  $(".modal__body", modal).textContent = n.tresc;
  $(".modal__box", modal).classList.remove("modal__box--wide");
  $(".modal__actions", modal).innerHTML = n.grafika ? `<button class="btn btn--red btn--sm" id="fbImg">Pobierz grafikę na Facebooka</button>` : "";
  if (n.grafika) $("#fbImg").onclick = () => fbGraphic(n.grafika);
  modal.hidden = false; $(".modal__x", modal).focus();
};
/* wspólne tło grafik 1080×1080 (wynik meczu, zbiórka): granat, czerwony pas, logo */
const gfxBase = async () => {
  await Promise.all(["900 italic 80px 'Barlow Condensed'", "600 30px 'Barlow Condensed'", "500 30px Inter", "600 30px Inter"].map(f => document.fonts.load(f)));
  const logo = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = "img/logo.webp"; });
  const S = 1080, c = document.createElement("canvas"); c.width = c.height = S;
  const x = c.getContext("2d"), H = (w, sz) => `${w} ${sz}px 'Barlow Condensed', Impact, sans-serif`;
  const bg = x.createRadialGradient(780, 260, 60, 540, 540, 900);
  bg.addColorStop(0, "#183a7a"); bg.addColorStop(.5, "#0b1f44"); bg.addColorStop(1, "#06122b");
  x.fillStyle = bg; x.fillRect(0, 0, S, S);
  x.save(); x.translate(-60, 0); x.rotate(.49); x.fillStyle = "#e3141f"; x.fillRect(0, -300, 70, 1700); x.globalAlpha = .55; x.fillRect(110, -300, 22, 1700); x.restore();
  x.save(); x.beginPath(); x.arc(940, 140, 92, 0, 7); x.fillStyle = "#fff"; x.fill(); x.clip(); x.drawImage(logo, 848, 48, 184, 184); x.restore();
  return { c, x, H };
};
const savePng = (c, name) => { const a = document.createElement("a"); a.download = name; a.href = c.toDataURL("image/png"); a.click(); };
/* grafika z wynikiem meczu, rysowana w przeglądarce */
const fbGraphic = async g => {
  const { c, x, H } = await gfxBase();
  const res = g.our > g.their ? "Wygrana!" : g.our < g.their ? "Porażka" : "Remis";
  x.fillStyle = "#ffd1d3"; x.font = H(600, 30); x.letterSpacing = "6px";
  x.fillText(`${g.liga} · ${kol(g.kolejka)}`.toUpperCase(), 150, 120); x.letterSpacing = "0px";
  x.fillStyle = "#fff"; x.font = H("900 italic", 120); x.fillText(res.toUpperCase(), 150, 250);
  x.font = H("900 italic", 330); x.fillStyle = "#fff"; x.fillText(String(g.our), 150, 560);
  const wO = x.measureText(String(g.our)).width; x.fillStyle = "#ff3b30"; x.fillText(":", 160 + wO, 545);
  x.fillStyle = "#fff"; x.fillText(String(g.their), 230 + wO, 560);
  x.font = H("900 italic", 58); x.fillStyle = "#fff"; x.fillText(g.team.toUpperCase(), 150, 650);
  x.font = H(600, 40); x.fillStyle = "rgba(255,255,255,.75)";
  let opp = "vs " + g.opp; while (x.measureText(opp).width > 820) opp = opp.slice(0, -2) + "…";
  x.fillText(opp, 150, 705);
  if (g.best.length) {
    x.fillStyle = "rgba(255,255,255,.08)"; x.beginPath(); x.roundRect(150, 760, 820, 84 + g.best.length * 52, 24); x.fill();
    x.fillStyle = "#ff3b30"; x.font = H(600, 28); x.letterSpacing = "5px"; x.fillText("NAJLEPSI W MECZU", 186, 806); x.letterSpacing = "0px";
    g.best.forEach(([n, sw, dw], i) => {
      x.fillStyle = "#fff"; x.font = "600 34px Inter, sans-serif"; x.fillText(n, 186, 862 + i * 52);
      x.font = H("900 italic", 40); x.textAlign = "right"; x.fillText(`${sw}${dw ? ` + ${dw} debel` : ""}`, 934, 862 + i * 52); x.textAlign = "left";
    });
  }
  x.fillStyle = "rgba(255,255,255,.55)"; x.font = "500 24px Inter, sans-serif"; x.fillText(`${fmtDate(g.data)} · suchyrawr.github.io/mlks-victoria`, 150, 1040);
  savePng(c, `victoria_${g.data}_${g.our}-${g.their}.png`);
};
/* grafika zbiórki: tytuł, opis i pasek postępu prosto z dane.js */
const wrapText = (x, s, w) => s.split(" ").reduce((ls, word) => {
  const t = ls.length ? ls[ls.length - 1] + " " + word : word;
  if (ls.length && x.measureText(t).width <= w) ls[ls.length - 1] = t; else ls.push(word);
  return ls;
}, []);
const needGraphic = async n => {
  const { c, x, H } = await gfxBase();
  const ico = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no;
    i.src = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><style>circle:last-child{fill:#ff3b30;stroke:none}</style>${ICON[n.typ] || ICON.pilki}</svg>`); });
  const L = 150, Wd = 800, p = n.cel ? Math.min(100, Math.round(100 * n.jest / n.cel)) : 0;
  x.fillStyle = "#ffd1d3"; x.font = H(600, 30); x.letterSpacing = "6px";
  x.fillText("WESPRZYJ VICTORIĘ · ZBIÓRKA", L, 120); x.letterSpacing = "0px";
  x.drawImage(ico, L - 10, 165, 160, 160);
  if (n.pilne) {
    x.fillStyle = "#e3141f"; x.beginPath(); x.roundRect(L + 175, 222, 250, 52, 10); x.fill();
    x.fillStyle = "#fff"; x.font = H("900 italic", 36); x.fillText("NAJPILNIEJSZE", L + 195, 261);
  }
  x.fillStyle = "#fff"; x.font = H("900 italic", 110);
  const tl = wrapText(x, n.tytul.toUpperCase(), Wd).slice(0, 2);
  tl.forEach((l, i) => x.fillText(l, L, 440 + i * 100));
  x.font = "500 32px Inter, sans-serif"; x.fillStyle = "rgba(255,255,255,.8)";
  let dl = wrapText(x, n.opis, Wd);
  if (dl.length > 4) { dl = dl.slice(0, 4); dl[3] = dl[3].replace(/\s*\S+$/, " …"); }
  dl.forEach((l, i) => x.fillText(l, L, 440 + tl.length * 100 + 10 + i * 44));
  // pasek postępu
  x.font = H("900 italic", 44); x.fillStyle = "#fff";
  x.fillText(n.jest > 0 ? `ZEBRANO ${n.jest} Z ${n.cel} ${n.jedn}`.toUpperCase() : `POTRZEBUJEMY: ${n.cel} ${n.jedn}`.toUpperCase(), L, 845);
  x.textAlign = "right"; x.fillStyle = "#ffd84d"; x.fillText(n.jest > 0 ? `${p}%` : "BĄDŹ PIERWSZY!", L + Wd, 845); x.textAlign = "left";
  x.fillStyle = "rgba(255,255,255,.14)"; x.beginPath(); x.roundRect(L, 866, Wd, 36, 18); x.fill();
  if (p > 0) {
    const gr = x.createLinearGradient(L, 0, L + Wd, 0); gr.addColorStop(0, "#e3141f"); gr.addColorStop(1, "#ff8a3d");
    x.fillStyle = gr; x.beginPath(); x.roundRect(L, 866, Math.max(36, Wd * p / 100), 36, 18); x.fill();
  }
  x.fillStyle = "#fff"; x.font = H("900 italic", 52); x.fillText("CHCESZ POMÓC?", L, 985);
  x.fillStyle = "#ffd84d"; x.font = "600 30px Inter, sans-serif"; x.fillText("suchyrawr.github.io/mlks-victoria/#wesprzyj", L, 1035);
  savePng(c, `victoria_zbiorka_${n.typ}.png`);
};
const closeModal = () => { modal.hidden = true; lastFocus?.focus(); };
$("#newsGrid").addEventListener("click", e => { const c = e.target.closest(".card"); if (c) openNews(+c.dataset.i); });
$("#newsGrid").addEventListener("keydown", e => { const c = e.target.closest(".card"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openNews(+c.dataset.i); } });
modal.addEventListener("click", e => { if (e.target === modal || e.target.closest(".modal__x")) closeModal(); });
addEventListener("keydown", e => { if (e.key === "Escape" && !modal.hidden) closeModal(); });

/* ---------- profil zawodnika: wszystkie pojedynki sezonu z relacji meczowych ---------- */
const MATCH = {};
LG.druzyny.forEach(t => t.mecze.forEach(m => { if (m.id) MATCH[m.id] = m; }));
const openProfile = name => {
  const z = LG.zawodnicy.find(x => x.imie === name);
  if (!z) return;
  lastFocus = document.activeElement;
  const games = Object.entries(REL).flatMap(([id, r]) => r.poj.filter(p => p.nasi.includes(name)).map(p => ({ ...p, id, data: r.data, liga: r.liga })))
    .sort((a, b) => a.data.localeCompare(b.data) || a.nr - b.nr);
  const st = z.staty, sg = games.filter(g => g.nasi.length === 1);
  // wykres formy: każdy singiel to słupek w górę (wygrana) lub w dół (porażka), wysokość = przewaga setów
  const W = Math.max(sg.length * 18, 120);
  const chart = sg.length ? `<svg class="pchart" viewBox="0 0 ${W} 80" role="img" aria-label="Forma w singlu: ${sg.filter(won).length} wygranych z ${sg.length}">
    <line x1="0" y1="40" x2="${W}" y2="40" />${sg.map((g, i) => {
      const d = Math.abs(+g.wynik[0] - +g.wynik[2]) || 1, h = 10 + d * 9, w = won(g);
      return `<rect class="${w ? "w" : "p"}" x="${i * 18 + 3}" y="${w ? 40 - h : 40}" width="12" height="${h}" rx="3"><title>${esc(fmtDate(g.data))}: ${esc(g.rywale.join(" / "))} ${g.wynik}</title></rect>`;
    }).join("")}</svg>` : "";
  const riv = {};
  sg.forEach(g => { const k = g.rywale[0], r = riv[k] ||= [0, 0]; r[won(g) ? 0 : 1]++; });
  const rivals = Object.entries(riv).filter(([, r]) => r[0] + r[1] > 1).sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1]).slice(0, 4);
  let lastId;
  const rows = [...games].reverse().map(g => {
    const m = MATCH[g.id], head = g.id !== lastId ? `<li class="pgame__head">${esc(fmtDate(g.data))} · ${m ? `${esc(short(m.dom))} – ${esc(short(m.gosc))} ${esc(m.wynik || "")}` : esc(g.liga)}</li>` : "";
    lastId = g.id;
    const partner = g.nasi.filter(n => n !== name);
    return head + `<li class="pgame ${won(g) ? "is-w" : "is-p"}"><span class="pgame__k">${partner.length ? "Debel" : "Singiel"}</span>
      <span class="pgame__vs">${partner.length ? `w parze: ${esc(partner.join(", "))} · ` : ""}vs ${esc(g.rywale.join(" / "))}</span>
      <b>${esc(g.wynik)}</b><small>${esc(g.sety)}</small></li>`;
  }).join("");
  $(".modal__meta", modal).textContent = `${z.plec === "K" ? "Zawodniczka" : "Zawodnik"} · ${z.druzyny.map(d => "Drużyna " + roman(d)).join(", ")}`;
  $("#modalTitle").textContent = name;
  $(".modal__box", modal).classList.add("modal__box--wide");
  $(".modal__body", modal).innerHTML = `<div class="prof">
    <dl class="prof__nums"><div><dt>Single</dt><dd>${st.s[0]}–${st.s[1]}</dd></div><div><dt>Debel</dt><dd>${st.d[0]}–${st.d[1]}</dd></div>
      <div><dt>Sety</dt><dd>${st.sety[0]}:${st.sety[1]}</dd></div><div><dt>Skuteczność</dt><dd>${pct(st) >= 0 ? Math.round(pct(st) * 100) + "%" : "–"}</dd></div></dl>
    ${chart ? `<h4>Forma w singlu <small>od początku sezonu →</small></h4>${chart}` : ""}
    ${rivals.length ? `<h4>Najczęstsi rywale</h4><ul class="prof__riv">${rivals.map(([n, r]) => `<li>${esc(n)} <b>${r[0]}–${r[1]}</b></li>`).join("")}</ul>` : ""}
    <h4>Pojedynki w sezonie</h4><ol class="pgames">${rows}</ol>
    <p class="prof__src">Dane: <a href="https://liga.dozts.pl/index.php?action=player&id=${+z.id}" target="_blank" rel="noopener">profil zawodnika w serwisie DOZTS</a></p></div>`;
  modal.hidden = false; $(".modal__x", modal).focus();
};
$("#czlonkowie").addEventListener("click", e => { const c = e.target.closest("[data-name]"); if (c) openProfile(c.dataset.name); });
$("#czlonkowie").addEventListener("keydown", e => { const c = e.target.closest("[data-name]"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openProfile(c.dataset.name); } });

/* ---------- formularz: wysyłka e-mailem przez Web3Forms (bez własnego serwera) ---------- */
$("#signupForm").addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target, msg = $(".form__msg", f), btn = $("button[type=submit]", f);
  const say = (t, ok) => { msg.style.color = ok ? "#1a7f37" : "#e3141f"; msg.textContent = t; };
  if (!f.checkValidity()) { say("Uzupełnij wymagane pola i zaznacz zgodę."); f.reportValidity(); return; }
  const d = new FormData(f);
  if (d.get("botcheck")) return; // pułapka na boty: ukryte pole wypełniają tylko automaty
  const wiz = [d.get("wiz_www") && "strona internetowa klubu", d.get("wiz_fb") && "Facebook klubu"].filter(Boolean).join(", ") || "brak zgody";
  const body = `Zgłoszenie na trening\n\nUczestnik: ${d.get("imie")}\nWiek: ${d.get("wiek")}\nGrupa: ${d.get("grupa")}\nTelefon: ${d.get("telefon")}\nE-mail: ${d.get("email")}\nUwagi: ${d.get("uwagi")}\nZgoda na publikację wizerunku: ${wiz}`;
  const subject = "Zapis na trening — " + d.get("imie");
  if (!K.formularzKlucz) {
    location.href = `mailto:${K.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    say("Otwieramy Twój program pocztowy — wystarczy kliknąć „Wyślij”. Do zobaczenia przy stole! 🏓", true);
    return;
  }
  btn.disabled = true; say("Wysyłamy…", true);
  try {
    const r = await fetch("https://api.web3forms.com/submit", {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ access_key: K.formularzKlucz, subject, from_name: "Strona MLKS Victoria", replyto: d.get("email") || undefined,
        "Uczestnik": d.get("imie"), "Wiek": d.get("wiek"), "Grupa": d.get("grupa"), "Telefon": d.get("telefon"), "E-mail": d.get("email"), "Uwagi": d.get("uwagi"), "Zgoda na wizerunek": wiz })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.success) throw new Error(j.message || r.status);
    f.reset(); say("Dziękujemy! Zgłoszenie dotarło do klubu — odezwiemy się wkrótce. Do zobaczenia przy stole! 🏓", true);
  } catch (err) {
    say(`Nie udało się wysłać (${err.message}). Napisz do nas: ${K.email} lub zadzwoń: ${K.telefon}.`);
  } finally { btn.disabled = false; }
});

/* ---------- nawigacja ---------- */
const nav = $("#nav"), burger = $(".nav__burger");
burger.onclick = () => { const o = nav.classList.toggle("is-open"); burger.setAttribute("aria-expanded", o); };
$$(".nav__menu a").forEach(a => a.addEventListener("click", () => { nav.classList.remove("is-open"); burger.setAttribute("aria-expanded", false); }));
const links = $$(".nav__menu a:not(.btn)");
const navIO = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) links.forEach(a => a.classList.toggle("is-active", a.getAttribute("href") === "#" + e.target.id));
}), { rootMargin: "-45% 0px -50% 0px" });
$$("main section[id]").forEach(s => navIO.observe(s));

/* ---------- reveal, liczniki, split ---------- */
const split = $(".split");
split.innerHTML = [...split.textContent].map((c, i) => `<span class="ch" style="transition-delay:${200 + i * 70}ms">${c}</span>`).join("");
requestAnimationFrame(() => requestAnimationFrame(() => split.classList.add("is-in")));

const countUp = el => {
  const end = +el.dataset.count, suf = el.dataset.suffix || "", t0 = performance.now();
  const step = t => { const k = clamp((t - t0) / 1400); el.textContent = Math.round(end * smooth(k)) + suf; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
};
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add("is-in");
  $$("[data-count]", e.target).forEach(countUp);
  io.unobserve(e.target);
}), { threshold: .15 });
$$(".reveal").forEach((el, i) => { el.style.transitionDelay ||= (i % 4) * 90 + "ms"; io.observe(el); });

/* ---------- tilt, magnes, kursor-piłeczka ---------- */
if (!reduced && matchMedia("(hover:hover)").matches) {
  document.addEventListener("pointermove", e => {
    const t = e.target.closest?.(".tilt");
    $$(".tilt.is-tilting").forEach(x => { if (x !== t) { x.classList.remove("is-tilting"); x.style.transform = ""; } });
    if (t) {
      const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      t.classList.add("is-tilting");
      t.style.transform = `perspective(800px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) scale(1.02)`;
    }
    const m = e.target.closest?.(".magnet");
    $$(".magnet").forEach(b => { if (b !== m) b.style.transform = ""; });
    if (m) { const r = m.getBoundingClientRect(); m.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px)`; }
  });
}

/* ---------- HERO: piłeczki do odbijania paletką (kursor = paletka) ---------- */
const hero = $(".hero__canvas"), hctx = hero.getContext("2d"), heroEl = $(".hero"), hint = $(".hero__hint");
function drawBall(ctx, x, y, r, rot = 0, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
  const g = ctx.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r);
  g.addColorStop(0, "#fff"); g.addColorStop(.6, "#eef0f4"); g.addColorStop(1, "#a9b0bf");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.rotate(rot); ctx.strokeStyle = "rgba(227,20,31,.85)"; ctx.lineWidth = r * .22; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(0, 0, r * .62, -.9, .9); ctx.stroke(); // „logo” na piłce pokazuje rotację
  ctx.restore();
}
const PAD_R = 24, G = 1400, E_WALL = .82, E_PAD = 1.05, E_FLOOR = .55;
const balls = Array.from({ length: matchMedia("(max-width:700px)").matches ? 4 : 6 }, (_, i) => ({
  x: 0, y: 0, vx: (Math.random() - .5) * 500, vy: -300 - Math.random() * 500, r: 11 + Math.random() * 7, a: Math.random() * 6, spin: (Math.random() - .5) * 8, seed: i
}));
const pad = { x: -999, y: -999, px: -999, py: -999, vx: 0, vy: 0, on: false, ang: 0 };
const rings = []; let placed = false, streak = 0, best = 0;
// seria = odbicia z rzędu, dopóki żadna odbita piłka nie spadnie na podłogę; rekord zostaje w przeglądarce
try { best = +localStorage.getItem("victoria-rekord") || 0; } catch {}
const showScore = rec => {
  if (!hint) return;
  hint.classList.add("is-score"); hint.classList.toggle("is-record", !!rec);
  hint.textContent = rec ? `🏆 Nowy rekord: ${best}!` : `Seria: ${streak} · Rekord: ${best}`;
};
if (hint && best) hint.textContent += ` · Rekord: ${best}`;
heroEl.addEventListener("pointermove", e => {
  const r = heroEl.getBoundingClientRect(); pad.x = e.clientX - r.left; pad.y = e.clientY - r.top;
  // nad przyciskami i linkami zwykły kursor, w pozostałej części hero paletka
  pad.on = !e.target.closest("a,button");
  heroEl.classList.toggle("is-paddle", pad.on && e.pointerType === "mouse");
});
heroEl.addEventListener("pointerleave", () => { pad.on = false; heroEl.classList.remove("is-paddle"); });
heroEl.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") { const r = heroEl.getBoundingClientRect(); pad.x = pad.px = e.clientX - r.left; pad.y = pad.py = e.clientY - r.top; pad.on = !e.target.closest("a,button"); } });
heroEl.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") pad.on = false; });
function drawPaddle(c, x, y, ang) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = "#8a5a2b"; c.beginPath(); c.roundRect(-6, PAD_R * .75, 12, PAD_R * 1.1, 5); c.fill(); // rączka
  c.fillStyle = "#5c3a1a"; c.fillRect(-6, PAD_R * .75, 12, 4);
  c.fillStyle = "#1a1a1a"; c.beginPath(); c.ellipse(0, 0, PAD_R + 2, PAD_R * 1.08 + 2, 0, 0, 7); c.fill(); // krawędź
  const g = c.createRadialGradient(-PAD_R * .3, -PAD_R * .35, 4, 0, 0, PAD_R * 1.1);
  g.addColorStop(0, "#ff4a3d"); g.addColorStop(1, "#b80d16");
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, PAD_R, PAD_R * 1.08, 0, 0, 7); c.fill(); // okładzina
  c.restore();
}
let last = 0;
function heroFrame(t) {
  const w = hero.clientWidth, h = hero.clientHeight, dpr = Math.min(devicePixelRatio, 2);
  if (hero.width !== w * dpr) { hero.width = w * dpr; hero.height = h * dpr; }
  const dt = Math.min(.033, (t - last) / 1000 || .016); last = t;
  const fl = h - 22; // podłoga nad czerwonym paskiem, który nachodzi na dół hero
  if (!placed) { balls.forEach((b, i) => { b.x = w * (.35 + .6 * (i + .5) / balls.length); b.y = h * (.2 + .3 * Math.random()); }); placed = true; }
  // prędkość paletki z ruchu kursora (wygładzona)
  if (pad.px > -999) { pad.vx = lerp(pad.vx, (pad.x - pad.px) / dt, .5); pad.vy = lerp(pad.vy, (pad.y - pad.py) / dt, .5); }
  pad.px = pad.x; pad.py = pad.y;
  pad.ang = lerp(pad.ang, Math.max(-.6, Math.min(.6, pad.vx / 2500)) - .35, .2);
  hctx.setTransform(dpr, 0, 0, dpr, 0, 0); hctx.clearRect(0, 0, w, h);
  for (const b of balls) {
    b.vy += G * dt; b.vx *= .999; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.spin * dt; b.spin *= .995;
    if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * E_WALL; }
    if (b.x > w - b.r) { b.x = w - b.r; b.vx = -Math.abs(b.vx) * E_WALL; }
    if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy) * E_WALL; }
    if (b.y > fl - b.r) { // podłoga: każde odbicie niższe, po kilku piłka leży i toczy się do zatrzymania
      if (b.live) { b.live = false; if (streak) { streak = 0; showScore(); } }
      b.y = fl - b.r;
      if (b.vy > 160) b.vy = -b.vy * E_FLOOR;
      else { b.vy = 0; b.vx *= Math.pow(.15, dt); b.spin = b.vx / b.r; if (Math.abs(b.vx) < 4) b.vx = 0; }
    }
    if (pad.on) {
      const dx = b.x - pad.x, dy = b.y - pad.y, d = Math.hypot(dx, dy), min = PAD_R + b.r;
      if (d < min && d > 0) {
        const nx = dx / d, ny = dy / d, rvx = b.vx - pad.vx, rvy = b.vy - pad.vy, vn = rvx * nx + rvy * ny;
        b.x = pad.x + nx * min; b.y = pad.y + ny * min;
        if (vn < 0) {
          b.vx -= (1 + E_PAD) * vn * nx; b.vy -= (1 + E_PAD) * vn * ny;
          b.vy -= 120; // lekkie podbicie w górę, łatwiej żonglować
          const sp = Math.hypot(b.vx, b.vy); if (sp > 2600) { b.vx *= 2600 / sp; b.vy *= 2600 / sp; }
          b.spin += (rvx * ny - rvy * nx) / 60; // styczna składowa = rotacja
          rings.push({ x: pad.x + nx * PAD_R, y: pad.y + ny * PAD_R, t: 0, s: Math.min(1.6, Math.abs(vn) / 900) });
          b.live = true;
          if (++streak > best) { best = streak; try { localStorage.setItem("victoria-rekord", best); } catch {} }
          showScore(streak === best && streak > 1);
        }
      }
    }
    // cień na podłodze hero
    const k = 1 - Math.min(1, (fl - b.y) / fl);
    hctx.fillStyle = `rgba(0,0,0,${.12 + .25 * k})`; hctx.beginPath(); hctx.ellipse(b.x, fl - 1, b.r * (.6 + .6 * k), 3 + 2 * k, 0, 0, 7); hctx.fill();
    // smuga przy dużej prędkości
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > 900) {
      const g = hctx.createLinearGradient(b.x, b.y, b.x - b.vx * .04, b.y - b.vy * .04);
      g.addColorStop(0, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
      hctx.strokeStyle = g; hctx.lineWidth = b.r * 1.4; hctx.lineCap = "round";
      hctx.beginPath(); hctx.moveTo(b.x, b.y); hctx.lineTo(b.x - b.vx * .04, b.y - b.vy * .04); hctx.stroke();
    }
    drawBall(hctx, b.x, b.y, b.r, b.a, .95);
  }
  for (let i = rings.length - 1; i >= 0; i--) { // błysk w miejscu uderzenia
    const r = rings[i]; r.t += dt * 3;
    if (r.t > 1) { rings.splice(i, 1); continue; }
    hctx.strokeStyle = `rgba(255,255,255,${(1 - r.t) * .8})`; hctx.lineWidth = 2;
    hctx.beginPath(); hctx.arc(r.x, r.y, 6 + r.t * 30 * (r.s + .5), 0, 7); hctx.stroke();
  }
  if (pad.on) drawPaddle(hctx, pad.x, pad.y, pad.ang);
  if (!reduced && heroVisible) requestAnimationFrame(heroFrame);
}
let heroVisible = true;
new IntersectionObserver(([e]) => { const was = heroVisible; heroVisible = e.isIntersecting; if (heroVisible && !was) { last = performance.now(); requestAnimationFrame(heroFrame); } }).observe(heroEl);
requestAnimationFrame(heroFrame);

/* ---------- SCENA AKCJI: zawodnik z banera, sterowany przewijaniem ---------- */
const act = $(".action"), ac = $(".action__canvas"), x = ac.getContext("2d"), endCard = $(".action__end");
const P_HIT = .42, FREEZE = .025, P_OUT = P_HIT + FREEZE, P_CUT = .48, P_BACK = .8;
// ujęcie 2: lot piłki nad stołem (klip z lokalnego modelu LTX, co druga klatka), przewijane od P_CUT do P_BACK
const LOT_A = 14, LOT_B = 66, LOT_BOUNCE = 28; // piłka przelatuje nad taśmą siatki (kl. ~22) i odbija się po stronie rywala (kl. ~28)
const P_BOUNCE = P_CUT + (P_BACK - P_CUT) * (LOT_BOUNCE - LOT_A) / (LOT_B - LOT_A);
const keys = (arr, p) => {
  let i = 0; while (i < arr.length - 2 && p > arr[i + 1][0]) i++;
  const a = arr[i], b = arr[i + 1], t = smooth(clamp((p - a[0]) / (b[0] - a[0])));
  return a.slice(1).map((v, k) => lerp(v, b[k + 1], t));
};
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }; // deterministyczny „los”

// klatki forhendu: klip 1152×768 z lokalnego modelu wideo (LTX), zawodnik wycięty z tła w każdej klatce
const NF = 97, F_HIT = 40, FS = .846, FX = -10 / FS, FY = 40 - 70 / FS, FW = 768 / FS, FH = 512 / FS; // klatka 768×512 → współrzędne świata
const FRAMES = [[0, 0], [.2, 0], [.39, 36], [P_HIT, F_HIT], [P_OUT, F_HIT], [P_CUT, 60], [P_BACK, 70], [.84, 70], [.88, F_HIT], [1, F_HIT]];
const frameAt = p => keys(FRAMES, p)[0];
const HIT = [625, 330]; // rakietka w pozie z banera = moment uderzenia
const arcPt = (a, b, h, s) => [lerp(a[0], b[0], s), lerp(a[1], b[1], s) - 4 * h * s * (1 - s)];
function ball(p) {
  if (p < .14 || p >= P_CUT) return null;
  if (p < P_HIT) { const s = (p - .14) / (P_HIT - .14); return { pos: arcPt([1750, 140], HIT, 90, smooth(s) * .3 + s * .7), r: lerp(4, 11, s) }; }
  if (p < P_OUT) return { pos: HIT, r: 11 };
  return { pos: arcPt(HIT, [HIT[0] + 1100, HIT[1] - 40], 110, (p - P_OUT) / (P_CUT - P_OUT)), r: 11 };
}
const CAM = [[0, 330, 290, .82], [.12, 380, 300, 1], [.3, 420, 360, 1.25], [.38, 500, 330, 1.5], [P_HIT - .012, HIT[0] - 30, HIT[1], 2.2], [P_OUT, HIT[0], HIT[1], 2.4],
  [.47, 760, 310, 1.6], [P_CUT, 900, 300, 1.7], [P_BACK, 560, 300, 1.05], [.86, 580, 300, 1], [1, 560, 300, .95]];
const SLAMS = [[.03, .13, "JEDNA PIŁKA."], [.13, .23, "JEDEN CEL."], [P_BACK - .07, P_BACK + .05, "PUNKT!"]];
const SUBS = [[0, "Koncentracja. Hala cichnie."], [.22, "Zamach — rakietka schodzi pod piłkę."], [P_HIT - .012, "KONTAKT! Rakietka „szczotkuje” piłkę: topspin."],
  [P_CUT, "Piłka z rotacją przelatuje nad siatką…"], [P_BOUNCE, "…i spada po stronie rywala. Nie do odebrania!"], [P_BACK - .07, "Punkt dla Victorii!"], [.88, ""]];

const frames = [], lot = [];  // co druga klatka (1,5 MB) — wczytywane dopiero, gdy scena akcji jest blisko
new IntersectionObserver(([e], io) => {
  if (!e.isIntersecting) return;
  io.disconnect();
  for (let i = LOT_A; i <= LOT_B; i += 2) lot[i] = Object.assign(new Image(), { src: `img/lot/${String(i).padStart(2, "0")}.webp?v=6` });
  for (let i = 0; i < NF; i += 2) frames[i] = Object.assign(new Image(), { src: `img/forhend/${String(i).padStart(2, "0")}.webp?v=3` });
}, { rootMargin: "700px 0px" }).observe(act);
let zNow = 1;
const tint = document.createElement("canvas"), tg = tint.getContext("2d");
const grain = (() => { const c = document.createElement("canvas"); c.width = c.height = 200; const g = c.getContext("2d"), d = g.createImageData(200, 200);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 26; } g.putImageData(d, 0, 0); return c; })();

function frame(f) { // najbliższa wczytana klatka
  for (let d = 0; d < NF; d++) for (const i of [Math.round(f) - d, Math.round(f) + d]) { const im = frames[i]; if (im && im.complete && im.naturalWidth) return im; }
  return null;
}
const blurC = document.createElement("canvas"), blurG = blurC.getContext("2d");
function drawLot(p, w, h) { // ujęcie 2 na cały ekran, z lekkim najazdem kamery
  const k = clamp((p - P_CUT) / (P_BACK - P_CUT)), f = Math.round(lerp(LOT_A, LOT_B, k) / 2) * 2;
  let im = null; for (let d = 0; d < 97 && !im; d += 2) for (const i of [f - d, f + d]) { const c = lot[i]; if (c && c.complete && c.naturalWidth) { im = c; break; } }
  x.fillStyle = "#03091a"; x.fillRect(0, 0, w, h); if (!im) return;
  const cover = Math.max(w / im.naturalWidth, h / im.naturalHeight), push = 1.04 + k * .06;
  if (w < h) { // ekran pionowy: tło z rozmytej klatki, cała klatka na szerokość, żeby piłka nie uciekła z kadru
    const bw = im.naturalWidth * cover, bh = im.naturalHeight * cover;
    // rozmycie przez zmniejszenie i rozciągnięcie — Safari nie obsługuje ctx.filter
    blurC.width = 48; blurC.height = Math.round(48 * im.naturalHeight / im.naturalWidth); blurG.drawImage(im, 0, 0, blurC.width, blurC.height);
    x.imageSmoothingQuality = "high"; x.drawImage(blurC, (w - bw) / 2, (h - bh) / 2, bw, bh);
    x.fillStyle = "rgba(3,9,26,.55)"; x.fillRect(0, 0, w, h);
    const sc = w / im.naturalWidth * 1.15 * push, iw = im.naturalWidth * sc, ih = im.naturalHeight * sc;
    const top = (h - ih) / 2, bot = top + ih, F = Math.min(90, ih * .15);
    x.drawImage(im, (w - iw) / 2, top, iw, ih);
    for (const [y0, y1] of [[top + F, top], [bot - F, bot]]) { // miękkie przejście ostrej klatki w rozmyte tło
      const gr = x.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, "rgba(3,9,26,0)"); gr.addColorStop(1, "rgba(3,9,26,.6)");
      x.fillStyle = gr; x.fillRect(0, Math.min(y0, y1), w, F);
    }
  } else { const sc = cover * push, iw = im.naturalWidth * sc, ih = im.naturalHeight * sc; x.drawImage(im, (w - iw) / 2, (h - ih) / 2, iw, ih); }
}
function drawFrame(f, alpha = 1, glow = true, dx = 0) {
  const im = frame(f); if (!im) return;
  x.globalAlpha = alpha;
  if (glow) { x.shadowColor = "rgba(227,20,31,.85)"; x.shadowBlur = 26 * zNow; }
  x.drawImage(im, FX + dx, FY, FW, FH); x.shadowBlur = 0; x.globalAlpha = 1;
}
function drawPlayer(p, t, ab, vel) {
  const f = frameAt(p);
  // smuga ruchu: wcześniejsze klatki zamachu jako półprzezroczyste echa
  const fast = clamp((p - .36) / .02) * clamp((.53 - p) / .03) * (p < P_HIT || p > P_OUT ? 1 : 0);
  if (fast > 0) for (let k = 5; k > 0; k--) drawFrame(f - k * 2, .14 * fast, false);
  const blur = Math.min(Math.abs(vel) / 4, 40);
  if (blur > 2) for (let k = 4; k > 0; k--) drawFrame(f, .12, false, -Math.sign(vel) * blur * k / 4 / zNow);
  const im = frame(f);
  if (ab > .5 && im) { // aberracja chromatyczna: czerwona i niebieska kopia postaci
    tint.width = im.naturalWidth; tint.height = im.naturalHeight;
    [["#ff2030", -1], ["#2a7bff", 1]].forEach(([col, s]) => {
      tg.globalCompositeOperation = "copy"; tg.drawImage(im, 0, 0); tg.globalCompositeOperation = "source-atop"; tg.fillStyle = col; tg.fillRect(0, 0, tint.width, tint.height);
      x.globalAlpha = .5; x.drawImage(tint, FX + s * ab / zNow, FY, FW, FH); x.globalAlpha = 1;
    });
  }
  drawFrame(f);
}

function actionScene(p, t) {
  const w = ac.clientWidth, h = ac.clientHeight, dpr = Math.min(devicePixelRatio, 2);
  if (ac.width !== Math.round(w * dpr) || ac.height !== Math.round(h * dpr)) { ac.width = Math.round(w * dpr); ac.height = Math.round(h * dpr); }
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const impact = clamp(1 - Math.abs(p - P_HIT) / .03), boom = clamp(1 - Math.abs(p - (P_BACK - .07)) / .02), inB = p >= P_CUT && p < P_BACK;
  const lights = clamp(p / .05) * (p < .05 && rnd(Math.floor(t / 60)) > .7 ? .4 : 1);

  // tło hali
  const bg = x.createRadialGradient(w * .45, h * .35, 0, w * .5, h * .5, Math.max(w, h) * .8);
  bg.addColorStop(0, `rgb(${20 + 20 * lights},${40 + 30 * lights},${90 + 40 * lights})`); bg.addColorStop(1, "#02060f");
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) { // snopy światła
    const bx = w * (.1 + i * .2) + Math.sin(t / 1700 + i * 2) * 40, g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `rgba(170,200,255,${.13 * lights})`); g.addColorStop(1, "rgba(170,200,255,0)");
    x.fillStyle = g; x.beginPath(); x.moveTo(bx - 20, 0); x.lineTo(bx + 20, 0); x.lineTo(bx + 260, h); x.lineTo(bx - 260, h); x.fill();
  }

  // kamera
  const zb = Math.min(h * .78 / 500, w * .95 / 700);
  const cam = q => keys(CAM, q);
  const [cx, cy, zm] = cam(p), z = zNow = zb * zm, vel = (cam(p)[0] - cam(clamp(p - .004))[0]) * z;
  const shake = (impact * 16 + boom * 12) * (p > P_HIT - .005 ? 1 : .3);
  const sx = (rnd(t) - .5) * shake, sy = (rnd(t + 1) - .5) * shake;
  const world = par => { x.setTransform(dpr, 0, 0, dpr, 0, 0); x.translate(w / 2 + sx, h * .5 + sy); x.scale(z, z); x.translate(-cx * par - 0 * (1 - par), -cy); };

  // czerwone cięcia w tle (paralaksa)
  world(.35); x.fillStyle = "rgba(227,20,31,.55)";
  for (let i = 0; i < 6; i++) { const X = i * 900 - 400; x.beginPath(); x.moveTo(X, -500); x.lineTo(X + 70 + i * 10, -500); x.lineTo(X - 300 + i * 10, 1100); x.lineTo(X - 370, 1100); x.fill(); }
  world(.6); x.font = "italic 900 420px 'Barlow Condensed', Impact, sans-serif"; x.fillStyle = "rgba(255,255,255,.04)"; x.fillText("VICTORIA", -200, 420);

  // stół i siatka
  world(1);
  x.fillStyle = "#0e2f73"; x.beginPath(); x.moveTo(-2000, 505); x.lineTo(3400, 505); x.lineTo(3400, 610); x.lineTo(-2000, 610); x.fill();
  x.fillStyle = "#123c92"; x.fillRect(-2000, 505, 5400, 10);
  x.fillStyle = "#fff"; x.fillRect(-2000, 502, 5400, 4); x.fillRect(1400, 505, 6, 100);
  x.fillStyle = "#03091a"; x.fillRect(-2000, 610, 5400, 800);
  x.fillStyle = "#111"; x.fillRect(1597, 430, 8, 76);
  x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = 1.5;
  for (let y = 434; y < 505; y += 8) { x.beginPath(); x.moveTo(1590, y); x.lineTo(1612, y); x.stroke(); }
  x.fillStyle = "#fff"; x.fillRect(1588, 426, 26, 6);

  // rozmycie przy szybkiej panoramie
  drawPlayer(p, t, impact * 6 + Math.min(Math.abs(vel) / 10, 10), vel);

  // piłka: przed uderzeniem lekka smuga, po uderzeniu wydłużona smuga ruchu
  const B = ball(p);
  if (B) {
    const after = p >= P_OUT, prev = ball(p - .006);
    if (prev && (after ? p - .006 >= P_OUT : p < P_HIT)) {
      const g = x.createLinearGradient(...prev.pos, ...B.pos); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, `rgba(255,255,255,${after ? .75 : .35})`);
      x.strokeStyle = g; x.lineCap = "round"; x.lineWidth = B.r * 1.7; x.beginPath(); x.moveTo(...prev.pos); x.lineTo(...B.pos); x.stroke();
    }
    drawBall(x, ...B.pos, B.r, -(after ? t / 18 : p * 30));
  }
  if (p >= P_HIT - .006 && p < P_HIT + .07) {
    const k = clamp((p - P_HIT + .006) / .076), a = Math.sin(Math.PI * clamp(k * 1.6));
    x.save(); x.globalCompositeOperation = "lighter";
    const fl = x.createRadialGradient(...HIT, 0, ...HIT, 90); fl.addColorStop(0, `rgba(255,255,255,${a})`); fl.addColorStop(.25, `rgba(255,190,170,${a * .5})`); fl.addColorStop(1, "rgba(255,80,60,0)");
    x.fillStyle = fl; x.beginPath(); x.arc(...HIT, 90, 0, 7); x.fill();
    x.translate(...HIT); x.scale(1, .025);
    const st = x.createRadialGradient(0, 0, 0, 0, 0, 900); st.addColorStop(0, `rgba(190,215,255,${a * .9})`); st.addColorStop(1, "rgba(120,160,255,0)");
    x.fillStyle = st; x.beginPath(); x.arc(0, 0, 900, 0, 7); x.fill(); x.restore();
    const kr = clamp((p - P_HIT) / .05);
    if (kr > 0 && kr < 1) { x.strokeStyle = `rgba(255,255,255,${(1 - kr) * .8})`; x.lineWidth = 3 * (1 - kr) + .5; x.beginPath(); x.arc(...HIT, 14 + kr * 150, 0, 7); x.stroke(); }
    if (kr > 0) for (let i = 0; i < 12; i++) {
      const an = -.9 + rnd(i) * 1.8, d = (60 + rnd(i + 50) * 160) * kr, px = HIT[0] + Math.cos(an) * d, py = HIT[1] + Math.sin(an) * d + 120 * kr * kr;
      x.strokeStyle = `rgba(255,${200 + rnd(i) * 55},${150 + rnd(i + 9) * 80},${1 - kr})`; x.lineWidth = 1.6;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px - Math.cos(an) * 14 * (1 - kr), py - Math.sin(an) * 14 * (1 - kr)); x.stroke();
    }
  }
  if (inB) { x.setTransform(dpr, 0, 0, dpr, 0, 0); drawLot(p, w, h); }

  // ekran: linie prędkości, pył, kolorowa poświata
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const speed = clamp((p - P_OUT) / .02) * clamp((P_CUT - p) / .01) + (inB ? 0 : clamp(Math.abs(vel) / 120));
  if (speed > 0) for (let i = 0; i < 46; i++) {
    const y = rnd(i + 200) * h, len = 80 + rnd(i + 300) * 260, xx = ((rnd(i + 400) * w * 2 - t * (1.2 + rnd(i) * 1.6)) % (w * 1.5) + w * 1.5) % (w * 1.5) - len;
    x.fillStyle = `rgba(255,255,255,${speed * .35 * rnd(i + 500)})`; x.fillRect(xx, y, len, 1 + rnd(i + 600) * 2);
  }
  for (let i = 0; i < 50; i++) {
    const px = (rnd(i + 700) * w + t * .01 * (1 + rnd(i))) % w, py = (rnd(i + 800) * h - t * .015 * rnd(i + 1) + h * 10) % h;
    x.fillStyle = `rgba(200,220,255,${.25 * lights * rnd(i + 900)})`; x.beginPath(); x.arc(px, py, 1 + rnd(i + 950) * 1.6, 0, 7); x.fill();
  }
  if (impact > 0) { x.fillStyle = `rgba(255,255,255,${impact ** 4 * .55})`; x.fillRect(0, 0, w, h); }
  const cutF = clamp(1 - Math.abs(p - P_CUT) / .006) + clamp(1 - Math.abs(p - P_BACK) / .006); // błysk na cięciu
  if (cutF > 0) { x.fillStyle = `rgba(255,255,255,${cutF * .7})`; x.fillRect(0, 0, w, h); }
  if (boom > 0) { x.fillStyle = `rgba(227,20,31,${boom * .35})`; x.fillRect(0, 0, w, h); }
  if (lights < 1) { x.fillStyle = `rgba(0,0,0,${(1 - lights) * .85})`; x.fillRect(0, 0, w, h); }

  // napisy „slam”
  for (const [a, b, txt] of SLAMS) {
    if (p < a || p > b) continue;
    const k = (p - a) / (b - a), sc = k < .15 ? lerp(2.6, 1, smooth(k / .15)) : 1 + (k - .15) * .1, al = k < .15 ? k / .15 : k > .85 ? (1 - k) / .15 : 1;
    x.save(); x.translate(w / 2, h * .5); x.scale(sc, sc); x.rotate(-.06); x.globalAlpha = al; x.textAlign = "center"; x.textBaseline = "middle";
    x.font = `italic 900 ${Math.min(w * .14, 170)}px 'Barlow Condensed', Impact, sans-serif`;
    x.fillStyle = txt === "PUNKT!" ? "#e3141f" : "#fff"; x.shadowColor = "rgba(0,0,0,.6)"; x.shadowBlur = 30; x.fillText(txt, 0, 0); x.restore();
  }

  // ziarno filmu + winieta
  x.save(); x.globalAlpha = .9; x.translate(-rnd(t) * 200, -rnd(t + 3) * 200); x.fillStyle = x.createPattern(grain, "repeat"); x.fillRect(0, 0, w + 200, h + 200); x.restore();
  const vg = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.max(w, h) * .75); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.75)");
  x.fillStyle = vg; x.fillRect(0, 0, w, h);

  // pasy kinowe + HUD kamery + napisy
  const bar = h * .1 * clamp(p / .03) * (1 - clamp((p - .86) / .05));
  x.fillStyle = "#000"; x.fillRect(0, 0, w, bar); x.fillRect(0, h - bar, w, bar);
  if (bar > 20) {
    x.font = "600 13px Inter, sans-serif"; x.textBaseline = "middle"; x.textAlign = "left";
    x.fillStyle = Math.floor(t / 500) % 2 ? "#e3141f" : "rgba(227,20,31,.3)"; x.beginPath(); x.arc(28, bar / 2, 6, 0, 7); x.fill();
    const fr = Math.floor(p * 12 * 25);
    x.fillStyle = "#fff"; x.fillText(`REC  00:00:${String(Math.floor(fr / 25)).padStart(2, "0")}:${String(fr % 25).padStart(2, "0")}`, 44, bar / 2);
    x.textAlign = "right"; x.fillStyle = p > .26 && p < P_BACK ? "#ffd84d" : "rgba(255,255,255,.6)";
    x.fillText(p >= P_HIT && p < P_OUT ? "❚❚ FREEZE" : p > .26 && p < P_BACK ? "SLOW-MO 0.25×" : "1.0×", w - 24, bar / 2);
    let sub = ""; for (const [a, s] of SUBS) if (p >= a) sub = s;
    x.textAlign = "center"; x.font = `500 ${Math.max(14, Math.min(20, w / 50))}px Inter, sans-serif`; x.fillStyle = "#fff"; x.fillText(sub, w / 2, h - bar / 2);
  }
}

let actOn = false;
new IntersectionObserver(([e]) => actOn = e.isIntersecting).observe(act);
function actionUpdate(t) {
  if (!actOn) return;
  const r = act.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight));
  actionScene(p, t);
  endCard.classList.toggle("is-on", p > .88);
}

/* ---------- pętla przewijania ---------- */
const prog = $(".progress span"), progBall = $(".progress i");
function onFrame(t) {
  const max = document.documentElement.scrollHeight - innerHeight, k = max > 0 ? scrollY / max : 0;
  prog.style.width = k * 100 + "%"; progBall.style.left = k * 100 + "%";
  nav.classList.toggle("is-solid", scrollY > 40);
  actionUpdate(t);
  requestAnimationFrame(onFrame);
}
requestAnimationFrame(onFrame);
})();
