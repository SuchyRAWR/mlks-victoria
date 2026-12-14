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
const roman = n => ["I", "II", "III", "IV", "V"][+(n.match(/ (\d)$/) || [0, 1])[1] - 1];
const score = m => { const [h, a] = m.wynik.split(":").map(Number), home = ours(m.dom); return { our: home ? h : a, their: home ? a : h, opp: home ? m.gosc : m.dom }; };
const verb = (o, t) => o > t ? "wygrywa" : o < t ? "przegrywa" : "remisuje";
const autoNews = LG.druzyny.flatMap(t => t.mecze.filter(m => m.wynik).map(m => {
  const { our, their, opp } = score(m);
  return { data: m.termin.slice(0, 10), kategoria: "Rozgrywki", tytul: `${short(t.nazwa)} ${verb(our, their)} ${our}:${their} z ${opp}`,
    tresc: `${t.liga}, kolejka ${m.kolejka} (${m.termin}).\n${m.dom} – ${m.gosc}: ${m.wynik}.\n\nWynik z serwisu ligowego DOZTS.` };
})).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 6);

const news = [...D.aktualnosci, ...autoNews].sort((a, b) => b.data.localeCompare(a.data));
$("#newsGrid").innerHTML = news.map((n, i) => `
  <article class="card reveal" data-cat="${esc(n.kategoria)}" data-i="${i}" tabindex="0" role="button" aria-label="Czytaj: ${esc(n.tytul)}">
    <span class="card__tag card__tag--${esc(n.kategoria)}">${esc(n.kategoria)}</span>
    <time datetime="${esc(n.data)}">${fmtDate(n.data)}</time>
    <h3>${esc(n.tytul)}</h3><p>${esc(n.tresc)}</p><span class="card__more">Czytaj dalej →</span>
  </article>`).join("");

const people = [...D.czlonkowie, ...LG.zawodnicy.map(z => ({ imie: z.imie, rola: z.plec === "K" ? "Zawodniczka" : "Zawodnik", opis: z.druzyny.map(d => `Drużyna ${roman(d)}`).join(" · ") }))];
$("#membersGrid").innerHTML = people.map(m => {
  const ini = m.imie.split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
  return `<div class="member reveal tilt"><div class="avatar">${m.zdjecie ? `<img src="${esc(m.zdjecie)}" alt="${esc(m.imie)}">` : esc(ini)}</div>
    <span class="role">${esc(m.rola)}</span><h3>${esc(m.imie)}</h3><p>${esc(m.opis)}</p></div>`;
}).join("");
const stats = $$(".stat");
if (LG.zawodnicy.length) {
  [[LG.zawodnicy.length, "zawodników w lidze"], [LG.druzyny.length, "drużyny w rozgrywkach"]].forEach(([n, l], i) => { $("b", stats[i]).dataset.count = n; $("span", stats[i]).textContent = l; });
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
  $("#teamTabs").innerHTML = LG.druzyny.map((t, i) => `<button class="chip" role="tab" data-team="${i}">${esc(short(t.nazwa))}</button>`).join("");
  $("#teamTabs").addEventListener("click", e => { const b = e.target.closest("[data-team]"); if (b) showTeam(+b.dataset.team); });
  showTeam(0);
  $("#ligaSource").innerHTML = `Dane: <a href="${esc(LG.zrodlo)}" target="_blank" rel="noopener">serwis ligowy DOZTS</a> · aktualizacja ${esc(LG.aktualizacja)}`;
}

$("#sponsorsGrid").innerHTML = D.sponsorzy.map(s => {
  const inner = s.logo ? `<img src="${esc(s.logo)}" alt="${esc(s.nazwa)}">` : esc(s.nazwa);
  return s.link ? `<a class="sponsor reveal" href="${esc(s.link)}" target="_blank" rel="noopener">${inner}</a>` : `<div class="sponsor reveal">${inner}</div>`;
}).join("");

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
  modal.hidden = false; $(".modal__x", modal).focus();
};
const closeModal = () => { modal.hidden = true; lastFocus?.focus(); };
$("#newsGrid").addEventListener("click", e => { const c = e.target.closest(".card"); if (c) openNews(+c.dataset.i); });
$("#newsGrid").addEventListener("keydown", e => { const c = e.target.closest(".card"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openNews(+c.dataset.i); } });
modal.addEventListener("click", e => { if (e.target === modal || e.target.closest(".modal__x")) closeModal(); });
addEventListener("keydown", e => { if (e.key === "Escape" && !modal.hidden) closeModal(); });

/* ---------- formularz: brak serwera, więc składamy e-mail ---------- */
$("#signupForm").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target, msg = $(".form__msg", f);
  if (!f.checkValidity()) { msg.style.color = "#e3141f"; msg.textContent = "Uzupełnij wymagane pola i zaznacz zgodę."; f.reportValidity(); return; }
  const d = new FormData(f);
  const body = `Zgłoszenie na trening\n\nUczestnik: ${d.get("imie")}\nWiek: ${d.get("wiek")}\nGrupa: ${d.get("grupa")}\nTelefon: ${d.get("telefon")}\nE-mail: ${d.get("email")}\nUwagi: ${d.get("uwagi")}`;
  location.href = `mailto:${K.email}?subject=${encodeURIComponent("Zapis na trening — " + d.get("imie"))}&body=${encodeURIComponent(body)}`;
  msg.style.color = "#1a7f37"; msg.textContent = "Otwieramy Twój program pocztowy — wystarczy kliknąć „Wyślij”. Do zobaczenia przy stole! 🏓";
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
  const cb = $(".cursor-ball");
  let cx = 0, cy = 0, tx = 0, ty = 0;
  addEventListener("pointermove", e => { tx = e.clientX; ty = e.clientY; cb.classList.add("is-on"); cb.classList.toggle("is-big", !!e.target.closest?.("a,button,.card")); });
  document.addEventListener("pointerleave", () => cb.classList.remove("is-on"));
  (function loop() { cx = lerp(cx, tx, .2); cy = lerp(cy, ty, .2); cb.style.translate = `${cx - cb.offsetWidth / 2}px ${cy - cb.offsetHeight / 2}px`; requestAnimationFrame(loop); })();
}

/* ---------- HERO: latające piłeczki ---------- */
const hero = $(".hero__canvas"), hctx = hero.getContext("2d");
let mx = 0, my = 0;
addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
const balls = Array.from({ length: 16 }, () => ({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .9, vx: (Math.random() - .5) * .0006, vy: (Math.random() - .5) * .0006, a: Math.random() * 6 }));
function drawBall(ctx, x, y, r, rot = 0, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
  const g = ctx.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r);
  g.addColorStop(0, "#fff"); g.addColorStop(.6, "#eef0f4"); g.addColorStop(1, "#a9b0bf");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.rotate(rot); ctx.strokeStyle = "rgba(227,20,31,.85)"; ctx.lineWidth = r * .22; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(0, 0, r * .62, -.9, .9); ctx.stroke(); // „logo” na piłce pokazuje rotację
  ctx.restore();
}
function heroFrame(t) {
  const w = hero.clientWidth, h = hero.clientHeight, dpr = Math.min(devicePixelRatio, 2);
  if (hero.width !== w * dpr) { hero.width = w * dpr; hero.height = h * dpr; }
  hctx.setTransform(dpr, 0, 0, dpr, 0, 0); hctx.clearRect(0, 0, w, h);
  for (const b of balls) {
    b.x = (b.x + b.vx + 1) % 1; b.y = (b.y + b.vy + 1) % 1; b.a += .01 / b.z;
    const r = 6 + b.z * 16;
    hctx.filter = b.z < .6 ? "blur(2px)" : "none";
    drawBall(hctx, b.x * w + mx * 60 * b.z, b.y * h + my * 60 * b.z + Math.sin(b.a) * 10, r, b.a * 3, .25 + b.z * .5);
  }
  hctx.filter = "none";
  if (!reduced && heroVisible) requestAnimationFrame(heroFrame);
}
let heroVisible = true;
new IntersectionObserver(([e]) => { const was = heroVisible; heroVisible = e.isIntersecting; if (heroVisible && !was) requestAnimationFrame(heroFrame); }).observe($(".hero"));
requestAnimationFrame(heroFrame);

/* ---------- SCENA AKCJI: zawodnik z banera, sterowany przewijaniem ---------- */
const act = $(".action"), ac = $(".action__canvas"), x = ac.getContext("2d"), endCard = $(".action__end");
const P_HIT = .42, FREEZE = .025, P_OUT = P_HIT + FREEZE;
const keys = (arr, p) => {
  let i = 0; while (i < arr.length - 2 && p > arr[i + 1][0]) i++;
  const a = arr[i], b = arr[i + 1], t = smooth(clamp((p - a[0]) / (b[0] - a[0])));
  return a.slice(1).map((v, k) => lerp(v, b[k + 1], t));
};
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }; // deterministyczny „los”

// klatki forhendu: klip 1152×768 z lokalnego modelu wideo (LTX), zawodnik wycięty z tła w każdej klatce
const NF = 97, F_HIT = 40, FS = .846, FX = -10 / FS, FY = 40 - 70 / FS, FW = 768 / FS, FH = 512 / FS; // klatka 768×512 → współrzędne świata
const FRAMES = [[0, 0], [.2, 0], [.39, 36], [P_HIT, F_HIT], [P_OUT, F_HIT], [.53, 72], [.84, 72], [.88, F_HIT], [1, F_HIT]];
const frameAt = p => keys(FRAMES, p)[0];
const HIT = [625, 330]; // rakietka w pozie z banera = moment uderzenia
const BOUNCE = [2050, 498], BOOM = [2750, 330];
const arcPt = (a, b, h, s) => [lerp(a[0], b[0], s), lerp(a[1], b[1], s) - 4 * h * s * (1 - s)];
function ball(p) {
  if (p < .14 || p > .76) return null;
  if (p < P_HIT) { const s = (p - .14) / (P_HIT - .14); return { pos: arcPt([1750, 140], HIT, 90, smooth(s) * .3 + s * .7), r: lerp(4, 11, s) }; }
  if (p < P_OUT) return { pos: HIT, r: 11 };
  if (p < .62) return { pos: arcPt(HIT, BOUNCE, 230, (p - P_OUT) / (.62 - P_OUT)), r: lerp(11, 9, (p - P_OUT) / .2) };
  return { pos: arcPt(BOUNCE, BOOM, 70, (p - .62) / .14), r: 9 };
}
const CAM = [[0, 330, 290, .82], [.12, 380, 300, 1], [.3, 420, 360, 1.25], [.38, 500, 330, 1.5], [P_HIT - .012, HIT[0] - 30, HIT[1], 2.2], [P_OUT, HIT[0], HIT[1], 2.4],
  [.5, 470, 235, 1.1], [.54, 520, 245, 1.05], [.6, 1750, 380, 1], [.7, 2250, 360, 1.05], [.77, 2650, 335, 1.25], [.86, 580, 300, 1], [1, 560, 300, .95]];
const SLAMS = [[.03, .13, "JEDNA PIŁKA."], [.13, .23, "JEDEN CEL."], [.76, .87, "PUNKT!"]];
const SUBS = [[0, "Koncentracja. Hala cichnie."], [.22, "Zamach — rakietka schodzi pod piłkę."], [P_HIT - .012, "KONTAKT! Rakietka „szczotkuje” piłkę: topspin."],
  [.5, "Piłka wiruje ponad 100 razy na sekundę."], [.66, "Odbicie… i piłka ucieka z gry."], [.78, "Punkt dla Victorii!"], [.88, ""]];

const frames = [];  // co druga klatka (1,5 MB) — wczytywane dopiero, gdy scena akcji jest blisko
new IntersectionObserver(([e], io) => {
  if (!e.isIntersecting) return;
  io.disconnect();
  for (let i = 0; i < NF; i += 2) frames[i] = Object.assign(new Image(), { src: `img/forhend/${String(i).padStart(2, "0")}.webp` });
}, { rootMargin: "700px 0px" }).observe(act);
let zNow = 1;
const tint = document.createElement("canvas"), tg = tint.getContext("2d");
const grain = (() => { const c = document.createElement("canvas"); c.width = c.height = 200; const g = c.getContext("2d"), d = g.createImageData(200, 200);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 26; } g.putImageData(d, 0, 0); return c; })();

function frame(f) { // najbliższa wczytana klatka
  for (let d = 0; d < NF; d++) for (const i of [Math.round(f) - d, Math.round(f) + d]) { const im = frames[i]; if (im && im.complete && im.naturalWidth) return im; }
  return null;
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
  const impact = clamp(1 - Math.abs(p - P_HIT) / .03), boom = clamp(1 - Math.abs(p - .755) / .025);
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
  drawPlayer(p, t, impact * 14 + Math.min(Math.abs(vel) / 10, 10), vel);

  // piłka: smuga, rotacja, błysk
  const B = ball(p);
  if (B) {
    const after = p >= P_HIT;
    for (let i = 16; i > 0; i--) {
      const q = ball(p - i * .0035); if (!q || (after && p - i * .0035 < P_OUT)) continue;
      const k = 1 - i / 16; x.fillStyle = after ? `rgba(255,${80 + 120 * k},${40 * k},${k * .6})` : `rgba(255,255,255,${k * .3})`;
      x.beginPath(); x.arc(...q.pos, q.r * (.4 + .6 * k), 0, 7); x.fill();
    }
    if (after) { const g = x.createRadialGradient(...B.pos, 0, ...B.pos, 40); g.addColorStop(0, "rgba(255,120,60,.55)"); g.addColorStop(1, "rgba(255,60,30,0)"); x.fillStyle = g; x.beginPath(); x.arc(...B.pos, 40, 0, 7); x.fill(); }
    const spin = after ? t / 18 : p * 30;
    drawBall(x, ...B.pos, B.r, -spin);
    if (p >= P_HIT && p < P_OUT + .005) { // bullet-time: pierścienie wokół zamrożonej piłki
      for (let k = 0; k < 3; k++) { x.save(); x.translate(...B.pos); x.rotate(t / (300 + k * 120) * (k % 2 ? -1 : 1)); x.scale(1, .35 + k * .1);
        x.strokeStyle = `rgba(255,255,255,${.7 - k * .2})`; x.lineWidth = 2 / z * 2; x.setLineDash([14, 10]); x.beginPath(); x.arc(0, 0, 30 + k * 16, 0, 7); x.stroke(); x.restore(); }
      x.setLineDash([]);
    }
    if (p >= P_OUT && p < .64) { x.save(); x.font = "700 14px Inter, sans-serif"; x.fillStyle = "#fff"; x.fillText(`${Math.round(90 + (p - P_HIT) * 400)} obr/s ↻`, B.pos[0] + 22, B.pos[1] - 18); x.restore(); }
  }
  // odbicie na stole
  const bk = clamp((p - .62) / .05); if (bk > 0 && bk < 1) { x.strokeStyle = `rgba(255,255,255,${1 - bk})`; x.lineWidth = 3; x.beginPath(); x.ellipse(BOUNCE[0], 505, 20 + bk * 80, 4 + bk * 10, 0, 0, 7); x.stroke(); }
  // fale uderzeniowe i iskry przy kontakcie
  if (p >= P_HIT && p < P_HIT + .09) {
    const k = (p - P_HIT) / .09;
    for (let r = 0; r < 3; r++) { const kk = clamp(k * 1.4 - r * .15); if (kk <= 0 || kk >= 1) continue; x.strokeStyle = `rgba(255,${200 - r * 60},${180 - r * 60},${1 - kk})`; x.lineWidth = 6 * (1 - kk) + 1; x.beginPath(); x.arc(...HIT, 10 + kk * 260, 0, 7); x.stroke(); }
    for (let i = 0; i < 46; i++) {
      const a = rnd(i) * Math.PI * 2, sp = 120 + rnd(i + 50) * 420, d = sp * k, px = HIT[0] + Math.cos(a) * d, py = HIT[1] + Math.sin(a) * d + 300 * k * k;
      x.strokeStyle = i % 3 ? `rgba(255,${180 + rnd(i) * 75},80,${1 - k})` : `rgba(255,255,255,${1 - k})`; x.lineWidth = 2.5;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px - Math.cos(a) * 22 * (1 - k), py - Math.sin(a) * 22 * (1 - k)); x.stroke();
    }
  }
  // eksplozja piłki = punkt
  if (p > .74 && p < .84) {
    const k = (p - .74) / .1;
    const g = x.createRadialGradient(...BOOM, 0, ...BOOM, 60 + k * 500); g.addColorStop(0, `rgba(255,240,220,${1 - k})`); g.addColorStop(.3, `rgba(255,60,40,${(1 - k) * .7})`); g.addColorStop(1, "rgba(227,20,31,0)");
    x.fillStyle = g; x.beginPath(); x.arc(...BOOM, 60 + k * 500, 0, 7); x.fill();
    for (let i = 0; i < 30; i++) { const a = rnd(i + 9) * Math.PI * 2, d = k * (200 + rnd(i + 3) * 500); x.fillStyle = `rgba(255,255,255,${1 - k})`; x.beginPath(); x.arc(BOOM[0] + Math.cos(a) * d, BOOM[1] + Math.sin(a) * d, 4 * (1 - k) + 1, 0, 7); x.fill(); }
  }

  // ekran: linie prędkości, pył, kolorowa poświata
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const speed = clamp((p - P_OUT) / .02) * clamp((.76 - p) / .04) + clamp(Math.abs(vel) / 120);
  if (speed > 0) for (let i = 0; i < 46; i++) {
    const y = rnd(i + 200) * h, len = 80 + rnd(i + 300) * 260, xx = ((rnd(i + 400) * w * 2 - t * (1.2 + rnd(i) * 1.6)) % (w * 1.5) + w * 1.5) % (w * 1.5) - len;
    x.fillStyle = `rgba(255,255,255,${speed * .35 * rnd(i + 500)})`; x.fillRect(xx, y, len, 1 + rnd(i + 600) * 2);
  }
  for (let i = 0; i < 50; i++) {
    const px = (rnd(i + 700) * w + t * .01 * (1 + rnd(i))) % w, py = (rnd(i + 800) * h - t * .015 * rnd(i + 1) + h * 10) % h;
    x.fillStyle = `rgba(200,220,255,${.25 * lights * rnd(i + 900)})`; x.beginPath(); x.arc(px, py, 1 + rnd(i + 950) * 1.6, 0, 7); x.fill();
  }
  if (impact > 0) { x.fillStyle = `rgba(255,255,255,${impact ** 3 * .85})`; x.fillRect(0, 0, w, h); }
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
  if (p >= P_HIT - .004 && p < P_OUT + .02) { // komiksowe „TOK!”
    const k = clamp((p - P_HIT + .004) / .01);
    x.save(); x.translate(w * .5 + 140, h * .5 - 120); x.rotate(-.18); x.scale(.6 + .4 * k, .6 + .4 * k);
    x.font = "italic 900 110px 'Barlow Condensed', Impact"; x.textAlign = "center"; x.lineWidth = 10; x.strokeStyle = "#0b1f44"; x.strokeText("TOK!", 0, 0); x.fillStyle = "#ffd84d"; x.fillText("TOK!", 0, 0); x.restore();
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
    x.textAlign = "right"; x.fillStyle = p > .26 && p < .56 ? "#ffd84d" : "rgba(255,255,255,.6)";
    x.fillText(p >= P_HIT && p < P_OUT ? "❚❚ FREEZE" : p > .26 && p < .56 ? "SLOW-MO 0.25×" : "1.0×", w - 24, bar / 2);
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
