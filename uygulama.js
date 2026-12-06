/* Kalem ve Kelâm · Dijital — çevrimdışı çalışan tek sayfalık uygulama */
"use strict";
const V = VERI;
const $ana = document.getElementById("ana");

/* ---------- yardımcılar ---------- */
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ar = (s, cls = "ar") => `<span class="${cls}" dir="rtl">${esc(s)}</span>`;
const karisik = s => esc(s).replace(/([؀-ۿ‌ﹰ-﻿][؀-ۿ‌ﹰ-﻿\s]*[؀-ۿﹰ-﻿]|[؀-ۿ])/g, m => `<span class="ar" dir="rtl">${m}</span>`);
const karistir = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sec = (a, n) => karistir(a).slice(0, n);
const rikaMetni = s => s.replace(/ڭ/g, "ك"); // Aref Ruqaa'da ڭ yok

/* ---------- kayıt (localStorage) ---------- */
const ANAH = "kalem-kelam-v1";
const YAYIN = /github\.io$/.test(location.hostname);   // internetteki yayın sürümü
const BIZE_YAZIN = "https://docs.google.com/forms/d/e/1FAIpQLSeKX5NBeBaiudzAsx7XNRmrNlDMBv82fJ-GYELKQKSLqEJMTQ/viewform?usp=pp_url&entry.929041082=" + encodeURIComponent("Kalem ve Kelâm (Osmanlıca)");
const K = (() => { try { return JSON.parse(localStorage.getItem(ANAH)) || {}; } catch (e) { return {}; } })();
K.skor ??= {}; K.okuma ??= []; K.harf ??= []; K.hafta ??= 8; K.gecmis ??= [];
const kaydet = () => { try { localStorage.setItem(ANAH, JSON.stringify(K)); } catch (e) {} };

/* ---------- veri türetmeleri ---------- */
const HARF_HAFTA = {};
V.haftalar.slice(0, 8).forEach(w => w.harf.split(/\s+/).forEach(h => { if (!(h in HARF_HAFTA)) HARF_HAFTA[h] = w.h; }));
V.harfler.forEach(h => { if (!(h.h in HARF_HAFTA)) HARF_HAFTA[h.h] = 8; });
const KONUM = ["tek", "baş", "orta", "son"];

/* noktasız yazım (kur_kitap.py'deki noktasiz() ile aynı kural) */
function noktasiz(s) {
  s = s.replace(/[ً-ْٰ]/g, "");
  let o = "";
  const harf = c => /[؀-ۿ]/.test(c) && c !== "‌";
  for (let i = 0; i < s.length; i++) {
    const c = s[i], son = !harf(s[i + 1] || "");
    if ("بتثپ".includes(c)) o += "ٮ";
    else if (c === "ن") o += son ? "ں" : "ٮ";
    else if (c === "ی") o += "ى";
    else if ("جچخ".includes(c)) o += "ح";
    else if (c === "ذ") o += "د";
    else if ("زژ".includes(c)) o += "ر";
    else if (c === "ش") o += "س";
    else if (c === "ض") o += "ص";
    else if (c === "ظ") o += "ط";
    else if (c === "غ") o += "ع";
    else if (c === "ف") o += "ڡ";
    else if (c === "ق") o += son ? "ٯ" : "ڡ";
    else if ("گڭ".includes(c)) o += "ك";
    else if (c === "ة") o += "ه";
    else o += c;
  }
  return o;
}

/* okunuşları karşılaştırmak için: kitap = kitâb, sonda b/p, d/t, c/ç, g/k aynı sayılır */
const latinNorm = l => l.toLocaleLowerCase("tr").replace(/[âà]/g, "a").replace(/[îì]/g, "i").replace(/[ûù]/g, "u").replace(/['’]/g, "")
  .replace(/b\b/g, "p").replace(/d\b/g, "t").replace(/c\b/g, "ç").replace(/g\b/g, "k").trim();
function kelimeHavuzu(n) {
  const m = new Map();
  V.haftalar.filter(w => w.h <= n).forEach(w => w.kelime.forEach(([o, l]) => { if (o && l && !m.has(o)) m.set(o, l); }));
  return [...m].map(([o, l]) => ({ o, l }));
}
function aktarmaHavuzu(n) {
  const m = new Map();
  V.haftalar.filter(w => w.h <= n).forEach(w => {
    w.aktarma.forEach(([l, o]) => { if (o && l && !/[\u0660-\u0669\d]/.test(o)) m.set(o, l); });
    w.kelime.forEach(([o, l]) => { if (o && l && !m.has(o) && !o.includes(" ")) m.set(o, l); });
  });
  return [...m].map(([o, l]) => ({ o, l }));
}

/* yanlış yazım çeldiricileri */
const CIFT = [["ق", "ك"], ["ط", "ت"], ["ص", "س"], ["غ", "گ"], ["ز", "ذ"], ["ح", "ه"], ["ث", "س"], ["ض", "ظ"], ["ع", "ا"]];
function celdiriciler(dogru) {
  const c = new Set();
  CIFT.forEach(([a, b]) => {
    if (dogru.includes(a)) c.add(dogru.replace(a, b));
    if (dogru.includes(b)) c.add(dogru.replace(b, a));
  });
  for (let i = 1; i < dogru.length; i++) if ("اوی".includes(dogru[i])) c.add(dogru.slice(0, i) + dogru.slice(i + 1));
  const ekle = ["و", "ا", "ی"];
  for (let i = 1; i < dogru.length; i++) if (!"اوی".includes(dogru[i - 1]) && !"اوی".includes(dogru[i])) ekle.forEach(e => c.add(dogru.slice(0, i) + e + dogru.slice(i)));
  c.delete(dogru);
  return sec([...c].filter(x => x.length > 1), 3);
}

/* ---------- yönlendirme ---------- */
const SAYFALAR = {
  "": anaSayfa, harfler: harflerSayfa, harf: harfSayfa, hafta: haftaSayfa,
  alistirma: alistirmaSayfa, secki: seckiSayfa, metin: metinSayfa, araclar: araclarSayfa, ilerleme: ilerlemeSayfa, kayit: kayitSayfa,
};
let temizle = null;
function git() {
  if (temizle) { temizle(); temizle = null; }
  const [ad, ...p] = location.hash.replace(/^#\/?/, "").split("/");
  (SAYFALAR[ad] || anaSayfa)(...p.map(decodeURIComponent));
  document.querySelectorAll("nav a").forEach(a => a.classList.toggle("aktif", a.dataset.n === ad || (ad === "harf" && a.dataset.n === "harfler") || (ad === "metin" && a.dataset.n === "secki") || (ad === "kayit" && a.dataset.n === "araclar")));
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", git);

/* ---------- ses: dijital/ses/ klasöründeki kayıtlar ---------- */
const SES_UZANTI = ["m4a", "mp3", "webm", "ogg"];
const sesOnbellek = {};
const iki = n => String(n).padStart(2, "0");
function sesBul(ad) {
  if (ad in sesOnbellek) return sesOnbellek[ad];
  sesOnbellek[ad] = new Promise(coz => {
    let i = 0;
    const dene = () => {
      if (i >= SES_UZANTI.length) return coz(null);
      const url = `ses/${ad}.${SES_UZANTI[i++]}`, a = new Audio();
      a.preload = "metadata";
      a.onloadedmetadata = () => coz(url);
      a.onerror = dene;
      a.src = url;
    };
    dene();
  });
  return sesOnbellek[ad];
}
function sesEkle(kutuId, ad, etiket = "🔊 Örnek okumayı dinle") {
  sesBul(ad).then(url => {
    const kutu = document.getElementById(kutuId); if (!url || !kutu) return;
    const a = new Audio(url), b = document.createElement("button");
    b.className = "dugme altin"; b.textContent = etiket;
    b.onclick = () => { if (a.paused) { a.play(); b.textContent = "■ Durdur"; } else { a.pause(); a.currentTime = 0; b.textContent = etiket; } };
    a.onended = () => b.textContent = etiket;
    kutu.appendChild(b);
    const onceki = temizle; temizle = () => { a.pause(); if (onceki) onceki(); };
  });
}

/* ---------- ana sayfa ---------- */
function anaSayfa() {
  const okunan = new Set(K.okuma.map(o => o.no));
  const duraklar = Object.entries(V.kademeler).map(([k, d]) => {
    const mt = V.metinler.filter(m => m.k == k), ok = mt.filter(m => okunan.has(m.no)).length;
    return `<a class="kart durak" style="--r:${d.renk}" href="#/secki/${k}">${ar(d.osm)}<b>${k}. ${esc(d.ad)}</b>
      <small>Program: ${(k - 1) * 8 + 1}.–${k * 8}. haftalar</small><small>Okuma seçkisi: ${esc(d.acik)}</small>
      <div class="cubuk"><i style="width:${mt.length ? ok / mt.length * 100 : 0}%"></i></div><small>${ok}/${mt.length} metin okundu</small></a>`;
  }).join("");
  const haftalar = Object.entries(V.kademeler).map(([k, d]) =>
    `<h2 style="color:${d.renk}">${k}. ${esc(d.ad)}</h2><div class="izgara i2">` +
    V.haftalar.filter(w => w.k == k).map(w =>
      `<a class="kart durak" style="--r:${d.renk};border-top-width:3px" href="#/hafta/${w.h}"><small>${w.h}. hafta</small><b>${esc(w.baslik)}</b>
       <small>${karisik(w.harf)}</small></a>`).join("") + "</div>").join("");
  $ana.innerHTML = `<div class="kahraman">${ar("قلم و كلام")}<b>Kalem ve Kelâm</b><p>Osmanlı Türkçesi okuma-yazma programının dijital yardımcısı · 4 durak, 32 hafta</p></div>
    <div class="izgara i2">${duraklar}</div>${haftalar}`;
}

/* ---------- hafta ---------- */
function haftaSayfa(n) {
  const w = V.haftalar.find(x => x.h == n); if (!w) return anaSayfa();
  const d = V.kademeler[w.k];
  $ana.innerHTML = `<p class="aciklama"><a href="#/">Ana sayfa</a> › ${w.k}. ${esc(d.ad)}</p>
    <h1 style="color:${d.renk}">${w.h}. Hafta · ${esc(w.baslik)}</h1>
    <div class="kart" style="border-left:5px solid ${d.renk}"><p style="margin:0 0 8px"><b>Odak:</b> ${karisik(w.harf)}</p><p style="margin:0">${karisik(w.bilgi)}</p></div>
    ${w.kelime.length ? `<h2>Haftanın kelimeleri</h2><p class="aciklama">Önce okumayı deneyin; okunuşu görmek için kelimeye dokunun.</p><div class="arac" id="dinle"></div>
      <div class="izgara i3">${w.kelime.map(([o, l]) => `<div class="kart satir" style="text-align:center">${ar(o)}<span class="ok">${esc(l)}</span></div>`).join("")}</div>` : ""}
    ${w.aktarma.length ? `<h2>Aktarma (Latin → Osmanlıca)</h2><p class="aciklama">Kelimeyi kâğıda yazın, sonra dokunarak kontrol edin.</p>
      <div class="izgara i3">${w.aktarma.map(([l, o]) => `<div class="kart satir" style="text-align:center"><b>${esc(l)}</b><span class="ok" style="font-style:normal">${ar(o)}</span></div>`).join("")}</div>` : ""}
    <div class="arac" style="margin-top:20px"><button class="dugme" id="calis">Bu haftaya kadar alıştırma yap</button>
      ${w.h > 1 ? `<a class="dugme ikincil" href="#/hafta/${w.h - 1}">‹ ${w.h - 1}. hafta</a>` : ""}${w.h < 32 ? `<a class="dugme ikincil" href="#/hafta/${+w.h + 1}">${+w.h + 1}. hafta ›</a>` : ""}</div>`;
  $ana.querySelectorAll(".satir").forEach(s => s.onclick = () => s.classList.toggle("acik"));
  document.getElementById("calis").onclick = () => { K.hafta = +w.h; kaydet(); location.hash = "#/alistirma"; };
  $ana.querySelectorAll(".satir .ar").forEach(e => e.style.fontSize = "32px");
  if (w.kelime.length) sesEkle("dinle", `hafta-${iki(w.h)}-kelimeler`, "🔊 Kelimeleri dinle");
}

/* ---------- harfler ---------- */
function harflerSayfa() {
  const gor = new Set(K.harf);
  $ana.innerHTML = `<h1>Harfler</h1><p class="aciklama">Bir harfe dokunun: dört biçimi, sesi, yazılış tarifi ve örnek kelimesi açılır. İncelediğiniz harfler ✓ ile işaretlenir (${gor.size}/${V.harfler.length}).</p>
    <div class="harfizgara">${V.harfler.map((h, i) => `<a class="harfkutu" href="#/harf/${i}">${ar(h.h)}<small>${esc(h.ad)}${gor.has(h.h) ? " ✓" : ""}</small></a>`).join("")}</div>
    <h2>Harf aileleri</h2><p class="aciklama">Aynı gövdeyi paylaşan harfler birlikte öğrenilir.</p>
    <div class="izgara i2">${V.aileler.map(([a, h, x]) => `<div class="kart"><b>${esc(a)}</b><div style="text-align:right;font-size:30px">${h.split(" ").map(c => ar(c)).join(" ")}</div><small class="aciklama">${karisik(x)}</small></div>`).join("")}</div>
    <h2>Harekeler</h2><div class="izgara i2">${V.harekeler.map(([h, a, s]) => `<div class="kart" style="display:flex;gap:14px;align-items:center"><span class="ar" style="font-size:40px">${h === "آ" ? "آ" : "ب" + h}</span><span><b>${esc(a)}</b><br><small>${karisik(s)}</small></span></div>`).join("")}</div>`;
}
function harfSayfa(i) {
  i = +i; const h = V.harfler[i]; if (!h) return harflerSayfa();
  if (!K.harf.includes(h.h)) { K.harf.push(h.h); kaydet(); }
  const [o, l, n] = h.ornek || [];
  $ana.innerHTML = `<p class="aciklama"><a href="#/harfler">Harfler</a> › ${esc(h.ad)}</p>
   <div class="harfdetay"><div class="devharf ar">${esc(h.h)}</div><div>
    <h1>${esc(h.ad)} <small style="color:var(--soluk);font-size:15px">${HARF_HAFTA[h.h]}. hafta · ${esc(h.aile)}</small></h1>
    <p style="margin:2px 0"><b>Ses:</b> ${karisik(h.ses)}</p>
    <p style="margin:2px 0"><b>Bitişme:</b> ${h.bit ? "iki yana da bitişir" : "yalnız sağdaki harfe bitişir; soldakine bitişmez"}${V.ebced[h.h] ? ` · <b>Ebced:</b> ${V.ebced[h.h]}` : ""}</p>
    <div class="formlar">${h.formlar.map((f, k) => `<div>${ar(f)}<small>${KONUM[k]}</small></div>`).join("")}</div>
    ${o ? `<div class="ornek">${ar(o)}<span><b>${esc(l)}</b>${n ? `<br><small>${karisik(n)}</small>` : ""}</span></div>` : ""}
   </div></div>
   ${h.adim?.length ? `<h2>Nasıl yazılır?</h2><ol>${h.adim.map(a => `<li>${karisik(a)}</li>`).join("")}</ol>` : ""}
   ${h.dikkat ? `<div class="dikkat"><b>Dikkat:</b> ${karisik(h.dikkat)}</div>` : ""}
   <h2>Kendin dene</h2><p class="aciklama">Parmağınızla ya da farenizle harfi kılavuz harfin üzerinden yazın.</p>
   <div class="kart" style="padding:8px"><canvas id="tuval" style="width:100%;height:260px;touch-action:none;display:block"></canvas>
   <div class="arac"><button class="dugme ikincil" id="sil">Temizle</button><label><input type="checkbox" id="kilavuz" checked> Kılavuz harf</label></div></div>
   <div class="gezinti">${i > 0 ? `<a class="dugme ikincil" href="#/harf/${i - 1}">‹ ${esc(V.harfler[i - 1].ad)}</a>` : "<span></span>"}${i < V.harfler.length - 1 ? `<a class="dugme ikincil" href="#/harf/${i + 1}">${esc(V.harfler[i + 1].ad)} ›</a>` : ""}</div>`;
  tuvalKur(h.h);
}
function tuvalKur(harf) {
  const cv = document.getElementById("tuval"), cx = cv.getContext("2d");
  const r = devicePixelRatio || 1; let cizgiler = [], aktif = null;
  const ciz = () => {
    const w = cv.clientWidth, hh = cv.clientHeight; cv.width = w * r; cv.height = hh * r; cx.setTransform(r, 0, 0, r, 0, 0);
    cx.clearRect(0, 0, w, hh); const taban = hh * .66;
    cx.strokeStyle = "#d8c9a3"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(10, taban); cx.lineTo(w - 10, taban); cx.stroke();
    if (document.getElementById("kilavuz").checked) {
      cx.fillStyle = "rgba(31,45,74,.13)"; cx.font = `${hh * .62}px ${getComputedStyle(document.body).getPropertyValue("--ar")}`;
      cx.textAlign = "center"; cx.textBaseline = "alphabetic"; cx.direction = "rtl"; cx.fillText(harf, w / 2, taban);
    }
    cx.strokeStyle = "#1f2d4a"; cx.lineCap = cx.lineJoin = "round"; cx.lineWidth = 7;
    cizgiler.forEach(c => { cx.beginPath(); c.forEach(([x, y], k) => k ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke(); });
  };
  const nokta = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); aktif = [nokta(e)]; cizgiler.push(aktif); ciz(); };
  cv.onpointermove = e => { if (aktif) { aktif.push(nokta(e)); ciz(); } };
  cv.onpointerup = cv.onpointercancel = () => { aktif = null; };
  document.getElementById("sil").onclick = () => { cizgiler = []; ciz(); };
  document.getElementById("kilavuz").onchange = ciz;
  const yeniden = () => ciz(); window.addEventListener("resize", yeniden); temizle = () => window.removeEventListener("resize", yeniden);
  (document.fonts?.ready || Promise.resolve()).then(ciz);
}

/* ---------- alıştırmalar ---------- */
const TURLER = {
  harf: { ad: "Harf Tanı", acik: "Gösterilen harfin adını seçin.", ikon: "ب" },
  kelime: { ad: "Kelime Oku", acik: "Osmanlıca kelimenin okunuşunu seçin.", ikon: "كتاب" },
  nokta: { ad: "Kayıp Nokta", acik: "Noktaları silinmiş kelimeyi tanıyın.", ikon: noktasiz("قلم") },
  aktar: { ad: "Aktar", acik: "Latin harfli kelimenin doğru Osmanlıca yazılışını seçin.", ikon: "Aa→ا" },
};
function alistirmaSayfa(tur) {
  if (tur && TURLER[tur]) return tur_baslat(tur);
  $ana.innerHTML = `<h1>Alıştırmalar</h1><p class="aciklama">Her tur 10 sorudur. Sorular yalnızca seçtiğiniz haftaya kadar öğrenilen harf ve kelimelerden gelir.</p>
    <div class="ayar"><label for="hf"><b>Şu haftaya kadar:</b></label><select id="hf">${V.haftalar.map(w => `<option value="${w.h}"${w.h == K.hafta ? " selected" : ""}>${w.h}. hafta</option>`).join("")}</select>
    <small class="aciklama" style="margin:0" id="havuz"></small></div>
    <div class="izgara i2">${Object.entries(TURLER).map(([k, t]) => `<a class="kart durak" style="--r:var(--altin2)" href="#/alistirma/${k}">
      ${k === "aktar" ? `<span style="font-size:30px;color:var(--altin2);display:block;text-align:right">Aa → ${ar("ا")}</span>` : ar(t.ikon)}
      <b>${t.ad}</b><small>${t.acik}</small><small>En iyi: ${K.skor[k] != null ? K.skor[k] + "/10" : "—"}</small></a>`).join("")}</div>`;
  const hf = document.getElementById("hf"), hv = document.getElementById("havuz");
  const bilgi = () => { const n = +hf.value; hv.textContent = `${V.harfler.filter(h => HARF_HAFTA[h.h] <= n).length} harf, ${kelimeHavuzu(n).length} kelime`; };
  hf.onchange = () => { K.hafta = +hf.value; kaydet(); bilgi(); }; bilgi();
}
function sorulariUret(tur, n) {
  const S = [];
  if (tur === "harf") {
    const h = V.harfler.filter(x => HARF_HAFTA[x.h] <= Math.max(n, 1));
    const havuz = h.length >= 4 ? h : V.harfler.slice(0, 7);
    for (let i = 0; i < 10; i++) {
      const d = havuz[Math.floor(Math.random() * havuz.length)];
      const konum = Math.floor(Math.random() * 4);
      const yan = sec(V.harfler.filter(x => x.ad !== d.ad && (x.aile === d.aile || Math.random() < .4)), 3);
      S.push({ goster: d.formlar[konum], ipucu: `${KONUM[konum]} biçimi`, dogru: d.ad, secenek: karistir([d.ad, ...yan.map(x => x.ad)]), ar: false });
    }
  } else if (tur === "kelime" || tur === "nokta") {
    let havuz = kelimeHavuzu(Math.max(n, 1)); if (tur === "nokta") havuz = havuz.filter(k => noktasiz(k.o) !== k.o);
    if (havuz.length < 4) havuz = kelimeHavuzu(8);
    sec(havuz, 10).forEach(d => {
      const yan = sec(havuz.filter(x => latinNorm(x.l) !== latinNorm(d.l) && x.o !== d.o && (tur !== "nokta" || noktasiz(x.o) !== noktasiz(d.o))), 3);
      S.push({ goster: tur === "nokta" ? noktasiz(d.o) : d.o, sonra: d.o, dogru: d.l, secenek: karistir([d.l, ...yan.map(x => x.l)]), ar: false, kucuk: d.o.length > 6 });
    });
  } else {
    let havuz = aktarmaHavuzu(Math.max(n, 1)).filter(k => celdiriciler(k.o).length >= 3);
    if (havuz.length < 4) havuz = aktarmaHavuzu(8).filter(k => celdiriciler(k.o).length >= 3);
    sec(havuz, 10).forEach(d => S.push({ goster: d.l, lat: true, dogru: d.o, secenek: karistir([d.o, ...celdiriciler(d.o)]), ar: true }));
  }
  return S;
}
function tur_baslat(tur) {
  const t = TURLER[tur], S = sorulariUret(tur, K.hafta); let i = 0, puan = 0, yanlislar = [];
  const soruGoster = () => {
    if (i >= S.length) return bitir();
    const s = S[i];
    $ana.innerHTML = `<p class="aciklama"><a href="#/alistirma">Alıştırmalar</a> › ${t.ad} · ${K.hafta}. haftaya kadar</p>
      <div class="kart soru"><div class="durum"><span>Soru ${i + 1}/${S.length}</span><span>Doğru: ${puan}</span></div>
      <span class="goster ${s.lat ? "lat" : "ar"}${s.kucuk ? " kucuk" : ""}" dir="${s.lat ? "ltr" : "rtl"}">${esc(s.goster)}</span>
      ${s.ipucu ? `<small class="aciklama">${esc(s.ipucu)}</small>` : ""}
      <div class="secenekler">${s.secenek.map(x => `<button class="secenek" data-v="${esc(x)}">${s.ar ? ar(x) : esc(x)}</button>`).join("")}</div>
      <div class="geri" id="geri"></div><button class="dugme" id="ileri" style="display:none">${i + 1 < S.length ? "Sonraki soru" : "Sonucu gör"}</button></div>`;
    $ana.querySelectorAll(".secenek").forEach(b => b.onclick = () => {
      const dogru = b.dataset.v === s.dogru;
      $ana.querySelectorAll(".secenek").forEach(x => { x.disabled = true; if (x.dataset.v === s.dogru) x.classList.add("dogru"); });
      if (dogru) puan++; else { b.classList.add("yanlis"); yanlislar.push(s); }
      const g = document.getElementById("geri");
      g.innerHTML = dogru ? "✓ Doğru!" : `Doğrusu: <b>${s.ar ? ar(s.dogru) : esc(s.dogru)}</b>`;
      if (s.sonra && tur === "nokta") { const gs = $ana.querySelector(".goster"); gs.textContent = s.sonra; gs.style.color = "var(--yesil)"; }
      const il = document.getElementById("ileri"); il.style.display = "inline-block"; il.focus(); il.onclick = () => { i++; soruGoster(); };
    });
  };
  const bitir = () => {
    const eski = K.skor[tur]; if (eski == null || puan > eski) K.skor[tur] = puan;
    K.gecmis.push({ tur, puan, hafta: K.hafta, t: Date.now() }); kaydet();
    $ana.innerHTML = `<div class="kart sonuc"><div class="puan">${puan}/${S.length}</div><p>${puan >= 9 ? "Mükemmel! Bir sonraki haftaya geçebilirsiniz." : puan >= 7 ? "Güzel! Yanlışlara bir göz atın." : "Bu haftanın kelimelerine yeniden bakmak iyi olur."}</p>
      ${yanlislar.length ? `<h2>Tekrar edilecekler</h2><table class="kel">${yanlislar.map(s => `<tr><td>${s.lat ? esc(s.goster) : ar(s.sonra || s.goster)}</td><td>${s.ar ? ar(s.dogru) : esc(s.dogru)}</td></tr>`).join("")}</table>` : ""}
      <div class="arac" style="justify-content:center;margin-top:18px"><button class="dugme" id="tekrar">Yeni tur</button><a class="dugme ikincil" href="#/alistirma">Alıştırmalar</a></div></div>`;
    document.getElementById("tekrar").onclick = () => tur_baslat(tur);
  };
  if (!S.length) { $ana.innerHTML = `<p>Bu hafta için soru bulunamadı.</p><a class="dugme" href="#/alistirma">Geri</a>`; return; }
  soruGoster();
}

/* ---------- okuma seçkisi ---------- */
function seckiSayfa(kSec) {
  const okunan = new Set(K.okuma.map(o => o.no));
  $ana.innerHTML = `<h1>Okuma Seçkisi</h1><p class="aciklama">60 metin, dört durak. Satıra dokununca okunuşu açılır. Okuma süresini ölçüp hızınızı takip edebilirsiniz.</p>
    <div class="arac">${Object.entries(V.kademeler).map(([k, d]) => `<a class="dugme ${k == (kSec || 1) ? "" : "ikincil"}" style="${k == (kSec || 1) ? `background:${d.renk}` : ""}" href="#/secki/${k}">${k}. ${esc(d.ad)}</a>`).join("")}</div>
    <p class="aciklama">${esc(V.kademeler[kSec || 1].acik)}</p>
    <div class="izgara metinliste" style="gap:7px">${V.metinler.filter(m => m.k == (kSec || 1)).map(m => `<a style="--r:${V.kademeler[m.k].renk}" href="#/metin/${m.no}"><span class="no">${m.no}</span><span><b>${esc(m.baslik)}</b><br><small style="margin:0">${esc(m.tur)}${m.yazi === "rika" ? " · rik'a" : ""}</small></span><small>${m.ks} kelime${okunan.has(m.no) ? " · ✓" : ""}</small></a>`).join("")}</div>`;
}
function metinSayfa(no) {
  const m = V.metinler.find(x => x.no == no); if (!m) return seckiSayfa();
  const d = V.kademeler[m.k], rk = m.yazi === "rika";
  const gecmis = K.okuma.filter(o => o.no == m.no);
  $ana.innerHTML = `<p class="aciklama"><a href="#/secki/${m.k}">Okuma Seçkisi</a> › ${m.k}. ${esc(d.ad)}</p>
   <h1 style="color:${d.renk}">${m.no}. ${esc(m.baslik)} <small style="font-size:15px;color:var(--soluk)">${esc(m.tur)}${rk ? " · rik'a" : ""} · ${m.ks} kelime</small></h1>
   <div class="arac"><button class="dugme" id="bas">▶ Okumaya başla</button><span class="sayac" id="sayac">0:00</span>
     <button class="dugme ikincil" id="hepsi">Tüm okunuşları göster</button>
     <span id="dinle"></span><label>Yazı boyu <input type="range" id="boy" min="22" max="48" value="${rk ? 36 : 30}"></label></div>
   <div class="okuma" id="okuma" style="--r:${d.renk}">${m.osm.map((s, k) => `<div class="satir">${ar(rk ? rikaMetni(s) : s, rk ? "rk" : "ar os")}<span class="ok">${esc(m.lat[k] || "")}</span></div>`).join("")}</div>
   ${m.not_ ? `<p class="aciklama" style="margin-top:8px"><i>${karisik(m.not_)}</i></p>` : ""}
   <div id="sonuc"></div>
   ${m.kel?.length ? `<h2>Kelimeler</h2><table class="kel">${m.kel.map(([o, l, a]) => `<tr><td class="ar">${esc(o)}</td><td><b>${esc(l)}</b>${a ? ` — ${karisik(a)}` : ""}</td></tr>`).join("")}</table>` : ""}
   ${m.soru?.length ? `<h2>Anlama soruları</h2><ol>${m.soru.map(s => `<li>${karisik(s)}</li>`).join("")}</ol>` : ""}
   ${gecmis.length ? `<h2>Okuma geçmişiniz</h2><p>${gecmis.map(o => `${new Date(o.t).toLocaleDateString("tr-TR")}: ${o.kdk} kelime/dk`).join(" · ")}</p>` : ""}
   <div class="gezinti">${m.no > 1 ? `<a class="dugme ikincil" href="#/metin/${m.no - 1}">‹ Önceki</a>` : "<span></span>"}${m.no < V.metinler.length ? `<a class="dugme ikincil" href="#/metin/${m.no + 1}">Sonraki ›</a>` : ""}</div>`;
  const ok = document.getElementById("okuma");
  ok.querySelectorAll(".satir").forEach(s => s.onclick = () => s.classList.toggle("acik"));
  document.getElementById("hepsi").onclick = e => { ok.classList.toggle("hepsi"); e.target.textContent = ok.classList.contains("hepsi") ? "Okunuşları gizle" : "Tüm okunuşları göster"; };
  const boy = document.getElementById("boy"); boy.oninput = () => ok.querySelectorAll(".satir > span:first-child").forEach(s => s.style.fontSize = boy.value + "px");
  let bas = null, zam = null; const sy = document.getElementById("sayac"), bt = document.getElementById("bas");
  const sure = sn => `${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, "0")}`;
  bt.onclick = () => {
    if (!bas) {
      bas = Date.now(); bt.textContent = "■ Bitirdim"; ok.classList.remove("hepsi");
      zam = setInterval(() => sy.textContent = sure(Math.floor((Date.now() - bas) / 1000)), 250);
    } else {
      clearInterval(zam); const sn = Math.max(1, Math.round((Date.now() - bas) / 1000)); bas = null;
      if (sn < 5) { bt.textContent = "▶ Yeniden oku"; document.getElementById("sonuc").innerHTML = `<p class="aciklama">Süre çok kısa (${sn} sn); ölçüm kaydedilmedi. Metni baştan sona okuyup sonra "Bitirdim"e basın.</p>`; return; }
      const kdk = Math.round(m.ks / (sn / 60));
      K.okuma.push({ no: m.no, sn, kdk, t: Date.now() }); kaydet();
      bt.textContent = "▶ Yeniden oku";
      document.getElementById("sonuc").innerHTML = `<div class="kart" style="margin-top:12px"><div class="buyuksonuc">${kdk} kelime/dakika</div>${sure(sn)} sürede ${m.ks} kelime okudunuz. ${hizYorum(m.k, kdk)}</div>`;
    }
  };
  temizle = () => clearInterval(zam);
  sesEkle("dinle", `metin-${iki(m.no)}`);
}
function hizYorum(k, kdk) {
  const hedef = { 1: 20, 2: 35, 3: 45, 4: 25 }[k]; // programdaki kademe sonu akıcılık hedefleri
  return kdk >= hedef ? `Programın bu durak sonu hedefi olan ${hedef} kelime/dk'yı (%90 doğrulukla) geçtiniz.` : `Programın bu durak sonu hedefi ${hedef} kelime/dk (%90 doğrulukla); düzenli tekrarla hızınız artacaktır.`;
}

/* ---------- araçlar ---------- */
function ebcedHesapla(s) {
  const es = { "آ": "ا", "أ": "ا", "إ": "ا", "پ": "ب", "چ": "ج", "ژ": "ز", "گ": "ك", "ڭ": "ك", "ى": "ی", "ي": "ی", "ة": "ه", "ک": "ك", "ئ": "ی", "ؤ": "و" };
  let t = 0; const d = [];
  for (const c of s) { const h = es[c] || c; if (V.ebced[h]) { t += V.ebced[h]; d.push(`<span style="white-space:nowrap">${ar(c)} = ${V.ebced[h]}</span>`); } }
  return { t, d };
}
const HICRI_AY = ["Muharrem", "Safer", "Rebîülevvel", "Rebîülâhir", "Cemâziyelevvel", "Cemâziyelâhir", "Receb", "Şa'bân", "Ramazân", "Şevvâl", "Zilka'de", "Zilhicce"];
function hicriParca(t) {
  const f = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" });
  const p = {}; f.formatToParts(t).forEach(x => p[x.type] = x.value);
  return { g: +p.day, a: +p.month, y: parseInt(p.year) };
}
function hicridenMiladi(y, a, g) {
  const tahmin = Date.UTC(622, 6, 19) + ((y - 1) * 354.367 + (a - 1) * 29.53 + (g - 1)) * 864e5;
  for (let k = -45; k <= 45; k++) { const t = new Date(tahmin + k * 864e5), p = hicriParca(t); if (p.y === y && p.a === a && p.g === g) return t; }
  return null;
}
/* 15 Ekim 1582'den önceki milâdî tarihler Jülyen takvimiyle yazılır (tarih kitaplarındaki gibi) */
const AYLAR_TR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const GREG_BAS = Date.UTC(1582, 9, 15);
const tJdn = t => Math.floor(t / 864e5) + 2440588;
const jdnT = j => new Date((j - 2440588) * 864e5);
function julyendenJdn(y, m, d) { const a = Math.floor((14 - m) / 12), y2 = y + 4800 - a, m2 = m + 12 * a - 3; return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 + Math.floor(y2 / 4) - 32083; }
function jdndenJulyen(j) { const c = j + 32082, d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
  return { g: e - Math.floor((153 * m + 2) / 5) + 1, a: m + 3 - 12 * Math.floor(m / 10), y: d - 4800 + Math.floor(m / 10) }; }
function miladiten(y, a, g) { const t = new Date(Date.UTC(2000, a - 1, g)); t.setUTCFullYear(y); return t < GREG_BAS ? jdnT(julyendenJdn(y, a, g)) : t; }
const tarihYaz = t => { if (t < GREG_BAS) { const j = jdndenJulyen(tJdn(t)); return `${j.g} ${AYLAR_TR[j.a - 1]} ${j.y} (Jülyen)`; }
  return `${t.getUTCDate()} ${AYLAR_TR[t.getUTCMonth()]} ${t.getUTCFullYear()}`; };
function araclarSayfa() {
  const tuslar = "ا آ ب پ ت ث ج چ ح خ د ذ ر ز ژ س ش ص ض ط ظ ع غ ف ق ك گ ڭ ل م ن و ه ی ء ة".split(" ");
  const bugun = new Date().toISOString().slice(0, 10);
  $ana.innerHTML = `<h1>Araçlar</h1>${YAYIN ? "" : `<p class="aciklama">Öğretmenler için: <a href="#/kayit">seçki metinlerini ve kelime listelerini kendi sesinizle kaydedin</a>; kayıtlar ilgili sayfalarda “Dinle” düğmesiyle çıkar.</p>`}
   <div class="kart"><h2 style="margin-top:0">Ebced hesaplayıcı</h2><p class="aciklama">Kelimeyi ya da tarih mısraını yazın (klavyenizle veya aşağıdaki Osmanlıca klavyeyle). پ چ ژ گ ڭ harfleri ب ج ز ك değerinde sayılır.</p>
    <input class="yazialan" id="eb" dir="rtl" value="بسم الله">
    <div class="klavye">${tuslar.map(t => `<button data-t="${t}">${t}</button>`).join("")}<button data-t=" " class="genis">boşluk</button><button data-t="⌫" class="genis">sil</button></div>
    <div class="buyuksonuc" id="ebs"></div><div class="aciklama" id="ebd" dir="ltr" style="font-size:15px"></div>
    <details style="margin-top:10px"><summary>Ebced tablosu</summary><div class="harfizgara" style="margin-top:8px">${Object.entries(V.ebced).map(([h, d]) => `<div class="harfkutu">${ar(h)}<small>${d}</small></div>`).join("")}</div></details></div>
   <div class="kart" style="margin-top:16px"><h2 style="margin-top:0">Tarih çevirici</h2>
    <p><b>Milâdî → Hicrî ve Rûmî</b></p><div class="ayar"><input type="date" id="md" value="${bugun}"></div><div id="mds" class="buyuksonuc" style="font-size:21px"></div>
    <p><b>Hicrî → Milâdî</b></p><div class="ayar"><input type="number" id="hg" min="1" max="30" value="1" style="width:70px"><select id="ha">${HICRI_AY.map((a, k) => `<option value="${k + 1}">${a}</option>`).join("")}</select><input type="number" id="hy" min="1" max="1600" value="1300" style="width:90px"> <button class="dugme" id="hc">Çevir</button></div>
    <div id="hs" class="buyuksonuc" style="font-size:21px"></div>
    <p class="aciklama">Hicrî hesap Ümmü'l-Kurâ takvimine göre yapılır; belgedeki tarih rü'yete göre bir gün farklı olabilir. 1582 öncesi milâdî tarihler, tarih kitaplarındaki gibi Jülyen takvimiyle girilir ve gösterilir (ör. İstanbul'un fethi: 29 Mayıs 1453 = 20 Cemâziyelevvel 857). Rûmî (mâlî) yıl 1 Mart'ta başlar ve yaklaşık değer olarak verilir; 1917 öncesi Rûmî gün-ay ayrıca 13 gün geriden gelir.</p>
    <h2>Hicrî ay kısaltmaları</h2><table class="kel">${V.aylar.map(([k, l, a]) => `<tr><td class="ar">${esc(k)}</td><td>${esc(l)}</td><td>${esc(a)}</td></tr>`).join("")}</table></div>
   <div class="kart bize-yazin-kart" style="margin-top:16px"><h2 style="margin-top:0">✉️ Bize Yazın</h2>
    <p class="aciklama">Bir hata gördünüz mü, bir öneriniz mi var? Bize yazın; cevap almak isterseniz e-posta adresinizi bırakabilirsiniz. (İnternet bağlantısı gerekir.)</p>
    <a class="dugme" href="${BIZE_YAZIN}" target="_blank" rel="noopener">✉️ Bize Yazın</a></div>`;
  const eb = document.getElementById("eb");
  const hesap = () => { const r = ebcedHesapla(eb.value); document.getElementById("ebs").textContent = `Toplam: ${r.t}`; document.getElementById("ebd").innerHTML = r.d.join(" + "); };
  eb.oninput = hesap; hesap();
  $ana.querySelectorAll(".klavye button").forEach(b => b.onclick = () => { eb.value = b.dataset.t === "⌫" ? [...eb.value].slice(0, -1).join("") : eb.value + b.dataset.t; hesap(); });
  const md = document.getElementById("md");
  const mc = () => {
    const [y, a, g] = md.value.split("-").map(Number); if (!y) return;
    const t = miladiten(y, a, g), h = hicriParca(t);
    const rumi = a >= 3 ? y - 584 : y - 585;
    document.getElementById("mds").innerHTML = `${tarihYaz(t)} = <b>${h.g} ${HICRI_AY[h.a - 1]} ${h.y}</b> (hicrî)${y >= 1789 && y <= 1926 ? ` · Rûmî yıl ≈ <b>${rumi}</b>` : ""}`;
  };
  md.onchange = mc; mc();
  document.getElementById("hc").onclick = () => {
    const t = hicridenMiladi(+document.getElementById("hy").value, +document.getElementById("ha").value, +document.getElementById("hg").value);
    document.getElementById("hs").innerHTML = t ? `= <b>${tarihYaz(t)}</b>${t < GREG_BAS ? "" : " (milâdî)"}` : "Bu tarih bulunamadı (ay 29 ya da 30 gün çeker; günü kontrol edin).";
  };
}

/* ---------- öğretmen: ses kaydı ---------- */
function kayitOgeleri() {
  const o = [];
  V.haftalar.filter(w => w.kelime.length).forEach(w => o.push({ ad: `hafta-${iki(w.h)}-kelimeler`, baslik: `${w.h}. hafta · kelimeler`,
    osm: w.kelime.map(k => k[0]), lat: w.kelime.map(k => k[1]), rk: false }));
  V.metinler.forEach(m => o.push({ ad: `metin-${iki(m.no)}`, baslik: `${m.no}. ${m.baslik}`, osm: m.osm, lat: m.lat, rk: m.yazi === "rika" }));
  return o;
}
function kayitSayfa(sec) {
  const og = kayitOgeleri();
  const tur = window.MediaRecorder ? (MediaRecorder.isTypeSupported("audio/mp4") ? ["audio/mp4", "m4a"] : ["audio/webm;codecs=opus", "webm"]) : null;
  $ana.innerHTML = `<p class="aciklama"><a href="#/araclar">Araçlar</a> › Ses kaydı</p><h1>Öğretmen: örnek okuma kaydı</h1>
   <p class="aciklama">Seçki metinlerini ve haftalık kelime listelerini kendi sesinizle kaydedin. Her kaydı <b>İndir</b> ile kaydedip uygulama klasöründeki
   <b>ses</b> klasörüne koyun; dosya adı otomatik verilir. Klasöre konan kayıtlar, ilgili sayfada “Dinle” düğmesiyle görünür.</p>
   ${YAYIN ? `<div class="dikkat">Bu sayfa, uygulamanın öğretmen bilgisayarındaki kopyası içindir. Burada yapılan kayıtlar yalnız sizin cihazınıza iner, siteye eklenmez.</div>` : ""}
   ${tur ? "" : `<div class="dikkat">Bu tarayıcı ses kaydını desteklemiyor. Chrome, Edge ya da güncel Safari ile açın.</div>`}
   <div class="arac"><label>Kayıt: <select id="sec">${og.map((x, i) => `<option value="${i}"${x.ad === sec ? " selected" : ""}>${esc(x.baslik)}</option>`).join("")}</select></label>
     <span id="durum" class="aciklama" style="margin:0"></span></div>
   <div class="okuma" id="okunacak" style="--r:var(--altin2)"></div>
   <div class="arac"><button class="dugme" id="kaydet"${tur ? "" : " disabled"}>● Kaydı başlat</button><span class="sayac" id="sure">0:00</span>
     <button class="dugme ikincil" id="dinleK" disabled>▶ Dinle</button><a class="dugme altin" id="indir" style="display:none">⬇ İndir</a>
     <button class="dugme ikincil" id="sonraki">Sonraki ›</button></div>
   <h2>Kayıt durumu</h2><div id="liste" class="izgara i3"></div>
   <p class="aciklama" style="margin-top:14px">İpuçları: sessiz bir oda, ağızdan bir karış uzakta mikrofon; yavaş ve net okuyun, satır sonlarında kısa bir nefes bırakın.
   Kelime listelerinde her kelimeyi bir kez, araya bir saniye koyarak okuyun. Mikrofon izni ilk kayıtta istenir.</p>`;
  const sel = document.getElementById("sec"), ok = document.getElementById("okunacak"), dur = document.getElementById("durum");
  const goster = () => {
    const x = og[+sel.value];
    ok.innerHTML = x.osm.map((s, i) => `<div class="satir acik">${ar(x.rk ? s.replace(/[ڭگ]/g, "ك") : s, x.rk ? "rk" : "ar os")}<span class="ok">${esc(x.lat[i] || "")}</span></div>`).join("");
    dur.textContent = `Dosya adı: ${x.ad}.${tur ? tur[1] : "…"}`;
    sesBul(x.ad).then(u => { if (+sel.value === og.indexOf(x)) dur.textContent += u ? " · ses klasöründe kaydı var ✓" : " · henüz kayıt yok"; });
    document.getElementById("indir").style.display = "none"; document.getElementById("dinleK").disabled = true;
  };
  sel.onchange = goster; goster();
  document.getElementById("sonraki").onclick = () => { sel.value = Math.min(og.length - 1, +sel.value + 1); goster(); };
  const liste = document.getElementById("liste");
  liste.innerHTML = og.map((x, i) => `<a class="kart" data-i="${i}" style="padding:8px 10px;text-decoration:none;font-size:14px">${esc(x.baslik)} <span id="d-${x.ad}" style="float:right">…</span></a>`).join("");
  liste.querySelectorAll("a").forEach(a => a.onclick = () => { sel.value = a.dataset.i; goster(); window.scrollTo(0, 0); });
  og.forEach(x => sesBul(x.ad).then(u => { const e = document.getElementById("d-" + x.ad); if (e) e.textContent = u ? "✓" : "—"; }));
  let rec = null, parca = [], akis = null, bas = 0, zam = null, ses = null;
  const btn = document.getElementById("kaydet"), sure = document.getElementById("sure");
  btn.onclick = async () => {
    if (rec && rec.state === "recording") { rec.stop(); return; }
    try { akis = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { dur.textContent = "Mikrofona erişilemedi: tarayıcı izni verilmedi ya da sayfa güvenli bağlamda açılmadı."; return; }
    parca = []; rec = new MediaRecorder(akis, { mimeType: tur[0] });
    rec.ondataavailable = e => e.data.size && parca.push(e.data);
    rec.onstop = () => {
      clearInterval(zam); akis.getTracks().forEach(t => t.stop());
      const blob = new Blob(parca, { type: tur[0] }), url = URL.createObjectURL(blob), x = og[+sel.value];
      ses = new Audio(url);
      const d = document.getElementById("dinleK"); d.disabled = false; d.onclick = () => { ses.currentTime = 0; ses.play(); };
      const ind = document.getElementById("indir"); ind.href = url; ind.download = `${x.ad}.${tur[1]}`; ind.style.display = "inline-block";
      btn.textContent = "● Yeniden kaydet";
    };
    rec.start(); bas = Date.now(); btn.textContent = "■ Kaydı bitir";
    zam = setInterval(() => { const sn = Math.floor((Date.now() - bas) / 1000); sure.textContent = `${Math.floor(sn / 60)}:${iki(sn % 60)}`; }, 250);
  };
  temizle = () => { clearInterval(zam); if (rec && rec.state === "recording") rec.stop(); if (ses) ses.pause(); };
}

/* ---------- ilerleme ---------- */
function ilerlemeSayfa() {
  const okunan = new Set(K.okuma.map(o => o.no));
  const son = K.okuma.slice(-20);
  const enCok = Math.max(40, ...son.map(o => o.kdk));
  const grafik = son.length > 1 ? `<svg viewBox="0 0 600 220" role="img" aria-label="Okuma hızı">${[0, .5, 1].map(f => `<line x1="40" x2="590" y1="${190 - f * 160}" y2="${190 - f * 160}" stroke="#eee3c9"/><text x="34" y="${194 - f * 160}" font-size="11" text-anchor="end" fill="#7a6a48">${Math.round(enCok * f)}</text>`).join("")}
     <polyline fill="none" stroke="#8a6d1d" stroke-width="2.5" points="${son.map((o, k) => `${40 + k * 550 / (son.length - 1)},${190 - o.kdk / enCok * 160}`).join(" ")}"/>
     ${son.map((o, k) => `<circle cx="${40 + k * 550 / (son.length - 1)}" cy="${190 - o.kdk / enCok * 160}" r="4" fill="${V.kademeler[V.metinler.find(m => m.no == o.no)?.k || 1].renk}"><title>${o.no}. metin: ${o.kdk} kelime/dk</title></circle>`).join("")}
     <text x="315" y="214" font-size="12" text-anchor="middle" fill="#7a6a48">son ${son.length} okuma · kelime/dakika</text></svg>` : `<p class="aciklama">Grafik için en az iki okuma süresi ölçün (Okuma Seçkisi › bir metin › Okumaya başla).</p>`;
  $ana.innerHTML = `<h1>İlerleme</h1><p class="aciklama">Kayıtlar yalnız bu cihazda, tarayıcınızda tutulur; hiçbir yere gönderilmez.</p>
   <div class="izgara i3">
    <div class="kart"><b>Harfler</b><div class="buyuksonuc">${K.harf.length}/${V.harfler.length}</div><small>incelendi</small></div>
    <div class="kart"><b>Okunan metin</b><div class="buyuksonuc">${okunan.size}/${V.metinler.length}</div><small>${K.okuma.length} okuma ölçümü</small></div>
    <div class="kart"><b>Alıştırma turu</b><div class="buyuksonuc">${K.gecmis.length}</div><small>${Object.entries(K.skor).map(([k, s]) => `${TURLER[k]?.ad}: ${s}/10`).join(" · ") || "henüz yok"}</small></div>
   </div>
   <h2>Okuma hızı</h2><div class="ilerleme">${grafik}</div>
   <h2>Duraklar</h2>${Object.entries(V.kademeler).map(([k, d]) => { const mt = V.metinler.filter(m => m.k == k), o = mt.filter(m => okunan.has(m.no)).length;
     return `<p style="margin:6px 0"><b style="color:${d.renk}">${k}. ${esc(d.ad)}</b> — ${o}/${mt.length}<span class="cubuk" style="display:block;--r:${d.renk}"><i style="width:${o / mt.length * 100}%"></i></span></p>`; }).join("")}
   <div class="arac" style="margin-top:20px"><button class="dugme ikincil" id="disa">Kayıtları dışa aktar</button><label class="dugme ikincil">İçe aktar<input type="file" id="ice" accept=".json" hidden></label><button class="dugme ikincil" id="sifirla" style="color:var(--kirmizi);border-color:var(--kirmizi)">Kayıtları sıfırla</button></div>`;
  document.getElementById("disa").onclick = () => {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(K, null, 1)], { type: "application/json" }));
    a.download = `kalem-kelam-ilerleme-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };
  document.getElementById("ice").onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(t => { try { const y = JSON.parse(t); if (!y || typeof y !== "object") throw 0; Object.assign(K, y); kaydet(); ilerlemeSayfa(); } catch (x) { alert("Dosya okunamadı."); } });
  };
  document.getElementById("sifirla").onclick = () => {
    if (confirm("Bu cihazdaki tüm ilerleme kayıtları silinsin mi? Bu işlem geri alınamaz.")) { localStorage.removeItem(ANAH); location.reload(); }
  };
}

/* ---------- başlat ---------- */
git();
if (YAYIN) { const n = document.getElementById("yayin-not");
  if (n) n.innerHTML = `<b>Deneme sürümü.</b> Osmanlıca metinler uzman okumasından geçmektedir. · <a href="indir.html">PDF kitapları indir</a>`; }
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
