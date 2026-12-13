// ============================================================
//  COMP CARD DINÁMICA
//  - Datos (cm/in, tallas EUR/UK/US) y estado compartido
//  - Versión web (HTML responsive) y PDF descargable (jsPDF, vectorial)
//  El PDF replica EXACTAMENTE la plantilla: página 1190.55 x 841.89 pt
//  y todas las coordenadas de abajo están en pt de esa plantilla.
//  Depende de: SITE, t(), currentLang (main.js) y jsPDF / qrcode (js/vendor)
// ============================================================

// Estado: se recuerda en localStorage y se puede forzar con ?units=in&sizes=us
const CC_KEYS = { units: "cc-units", sizes: "cc-sizes" };
const ccState = { units: "cm", sizes: "eu" };
const SIZE_PREFIX = { eu: "EUR", uk: "UK", us: "US" };

// ---------- Datos (valores exactos, sin cálculos) ----------
const CC_DATA = {
  age: 36,
  height:   { cm: "172 cm", in: "5'8\"" },
  chest:    { cm: "99 cm",  in: "38.98\"" },
  waist:    { cm: "83 cm",  in: "32.68\"" },
  hips:     { cm: "94 cm",  in: "37.01\"" },
  size:     { eu: "39", uk: "15.5", us: "15.5" },
  shoes:    { eu: "43", uk: "8",    us: "9" },
  shirt:    { eu: "39", uk: "15.5", us: "15.5" },
  trousers: { eu: "40", uk: "30",   us: "10" },
  hairKey: "stats.hairValue", eyesKey: "stats.eyesValue",
};

// Filas de la comp card (las de la plantilla) en el estado actual.
function compCardRows(opts = {}) {
  const { units, sizes } = ccState;
  const d = CC_DATA;
  const pre = SIZE_PREFIX[sizes];
  const len = (v) => v;
  return [
    { label: t("cc.age"), value: String(d.age) },
    { label: t("cc.height"), value: len(d.height[units]) },
    { label: t("cc.chest"), value: len(d.chest[units]) },
    { label: t("cc.waist"), value: len(d.waist[units]) },
    { label: t("cc.hips"), value: len(d.hips[units]) },
    { label: t("cc.size"), value: `${pre} ${d.size[sizes]}` },
    { label: t("cc.shoes"), value: `${pre} ${d.shoes[sizes]}` },
    { label: t("cc.shirt"), value: `${pre} ${d.shirt[sizes]}` },
    { label: t("cc.trousers"), value: `${pre} ${d.trousers[sizes]}` },
  ];
}
// Filas extra solo para el hero de la web (no están en la comp card)
function heroExtraRows() {
  return [
    { label: t("cc.hair"), value: t(CC_DATA.hairKey) },
    { label: t("cc.eyes"), value: t(CC_DATA.eyesKey) },
  ];
}

// ---------- Estado persistente y reactivo ----------
function loadCompCardState() {
  const q = new URLSearchParams(location.search);
  let units = q.get("units"), sizes = q.get("sizes");
  try {
    units = units || localStorage.getItem(CC_KEYS.units);
    sizes = sizes || localStorage.getItem(CC_KEYS.sizes);
  } catch (e) {}
  ccState.units = ["cm", "in"].includes(units) ? units : "cm";
  ccState.sizes = ["eu", "uk", "us"].includes(sizes) ? sizes : "eu";
  reflectCompCardState();
}
function reflectCompCardState() {
  document.documentElement.dataset.units = ccState.units;
  document.documentElement.dataset.sizes = ccState.sizes;
}
function saveCompCardState() {
  try {
    localStorage.setItem(CC_KEYS.units, ccState.units);
    localStorage.setItem(CC_KEYS.sizes, ccState.sizes);
  } catch (e) {}
}
// Cambia unidades o tallas: guarda, avisa y re-renderiza TODO al instante
function setCompCardPref(group, value) {
  if (ccState[group] === value) return;
  ccState[group] = value;
  saveCompCardState();
  reflectCompCardState();
  document.dispatchEvent(new CustomEvent("prefs:change", { detail: { group, value } }));
}
document.addEventListener("prefs:change", () => { renderStats(); renderCompCard(); });

// ---------- Render web ----------
// Escritorio: tarjeta apaisada idéntica al PDF. Móvil: panel con datos y fotos apiladas (CSS).
function renderCompCard() {
  const el = document.getElementById("compCard");
  if (!el) return;
  const rows = compCardRows({ card: true })
    .map((r) => `<div><dt>${r.label}</dt><dd>${r.value}</dd></div>`)
    .join("");
  const f = SITE.compCardPhotos;
  const img = (name) => `assets/img/compcard/${name}.jpg`;
  el.innerHTML = `
    <div class="cc-left" style="background-image:url('${img(f.bg)}')">
      <p class="cc-role">${t("cc.role")}</p>
      <h3 class="cc-name">Jorge Jiménez Trueba</h3>
      <dl class="cc-rows">${rows}</dl>
    </div>
    <div class="cc-photo cc-p1"><img src="${img(f.p1)}" alt="Jorge Jiménez Trueba" loading="lazy"></div>
    <div class="cc-photo cc-p2"><img src="${img(f.p2)}" alt="Jorge Jiménez Trueba" loading="lazy"></div>
    <div class="cc-photo cc-p3"><img src="${img(f.p3)}" alt="Jorge Jiménez Trueba" loading="lazy"></div>`;

  document.querySelectorAll(".cc-toggle button").forEach((b) => {
    const on = ccState[b.dataset.group] === b.dataset.value;
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", on);
  });
}

// ---------- PDF (plantilla exacta, en pt) ----------
const PDF = {
  W: 1190.55, H: 841.89,
  accent: [240, 138, 36],
  left: { x: 0, y: 0, w: 592, h: 841.89, fy: 0.5 },
  p1: { x: 600.5, y: 4.5, w: 288, h: 411.5, fy: 0.42 },
  p2: { x: 898, y: 4.5, w: 288, h: 411.5, fy: 0.42 },
  p3: { x: 600.5, y: 426, w: 585.5, h: 411, fy: 0.5 },
  role: { x: 60, baseline: 71.5, size: 22 },
  bar: { x: 60, y: 85, w: 1, h: 42 },
  name: { x: 71.5, baseline: 121.5, size: 38.5 },
  rows: { x: 60, baseline0: 167, step: 45.85, size: 17.5, valueGap: 15 },
};

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error("No se pudo cargar " + src));
    im.src = src;
  });
}

// Recorta "cover" a la caja (fy = posición vertical del recorte) y devuelve un JPEG.
// gradient: oscurece de izquierda (alpha a0) a derecha (alpha a1) como en la plantilla.
function coverJpeg(im, box, { gradient = null, ppp = 2.6 } = {}) {
  const cw = Math.round(box.w * ppp), ch = Math.round(box.h * ppp);
  const c = document.createElement("canvas");
  c.width = cw; c.height = ch;
  const ctx = c.getContext("2d");
  const s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
  const w = im.naturalWidth * s, h = im.naturalHeight * s;
  ctx.drawImage(im, (cw - w) / 2, (ch - h) * box.fy, w, h);
  if (gradient) {
    const g = ctx.createLinearGradient(0, 0, gradient.end * ppp, 0);
    g.addColorStop(0, `rgba(0,0,0,${gradient.a0})`);
    g.addColorStop(1, `rgba(0,0,0,${gradient.a1})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);
  }
  return c.toDataURL("image/jpeg", 0.9);
}

async function fetchFontBase64(url) {
  const buf = await (await fetch(url)).arrayBuffer();
  let bin = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

async function buildCompCardPdf() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: [PDF.W, PDF.H], compress: true });
  const fonts = { Regular: "normal", Medium: "medium", SemiBold: "semibold" };
  await Promise.all(Object.entries(fonts).map(async ([file, style]) => {
    const b64 = await fetchFontBase64(`assets/fonts/PlusJakartaSans-${file}.ttf`);
    doc.addFileToVFS(`pjs-${file}.ttf`, b64);
    doc.addFont(`pjs-${file}.ttf`, "PJS", style);
  }));

  const f = SITE.compCardPhotos;
  const [imBg, im1, im2, im3] = await Promise.all(
    [f.bg, f.p1, f.p2, f.p3].map((n) => loadImage(`assets/img/compcard/${n}.jpg`))
  );

  doc.setFillColor(0, 0, 0);
  doc.rect(0, 0, PDF.W, PDF.H, "F");
  const L = PDF.left;
  doc.addImage(coverJpeg(imBg, L, { gradient: { a0: 0.9, a1: 0.1, end: 500 } }), "JPEG", L.x, L.y, L.w, L.h);
  [["p1", im1], ["p2", im2], ["p3", im3]].forEach(([k, im]) => {
    const b = PDF[k];
    doc.addImage(coverJpeg(im, b), "JPEG", b.x, b.y, b.w, b.h);
  });

  // Cabecera: MODELO, barra naranja y nombre
  doc.setTextColor(...PDF.accent);
  doc.setFont("PJS", "normal"); doc.setFontSize(PDF.role.size);
  doc.text(t("cc.role"), PDF.role.x, PDF.role.baseline);
  doc.setFillColor(...PDF.accent);
  doc.rect(PDF.bar.x, PDF.bar.y, PDF.bar.w, PDF.bar.h, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("PJS", "medium"); doc.setFontSize(PDF.name.size);
  doc.text("JORGE JIMÉNEZ TRUEBA", PDF.name.x, PDF.name.baseline);

  // Filas
  const R = PDF.rows;
  compCardRows({ card: true }).forEach((r, i) => {
    const y = R.baseline0 + R.step * i;
    doc.setFont("PJS", "semibold"); doc.setFontSize(R.size);
    doc.text(r.label, R.x, y);
    const lw = doc.getTextWidth(r.label);
    doc.setFont("PJS", "normal");
    doc.text(r.value, R.x + lw + R.valueGap, y);
  });

  return doc;
}

async function downloadCompCard() {
  const btns = document.querySelectorAll("[data-cc-download]");
  btns.forEach((b) => { b.disabled = true; b.dataset.label = b.textContent; b.textContent = t("cc.generating"); });
  try {
    const doc = await buildCompCardPdf();
    const tag = `${ccState.units}-${ccState.sizes}-${currentLang}`;
    doc.save(`jorge-jimenez-trueba-compcard-${tag}.pdf`);
  } catch (err) {
    console.error(err);
    alert(t("cc.error"));
  } finally {
    btns.forEach((b) => { b.disabled = false; b.textContent = b.dataset.label; });
  }
}

// ---------- Eventos ----------
function initCompCard() {
  loadCompCardState();
  document.querySelectorAll(".cc-toggle button").forEach((b) =>
    b.addEventListener("click", () => setCompCardPref(b.dataset.group, b.dataset.value))
  );
  document.querySelectorAll("[data-cc-download]").forEach((b) => b.addEventListener("click", downloadCompCard));
}
