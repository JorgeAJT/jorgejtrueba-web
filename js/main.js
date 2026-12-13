// ============================================================
//  CONFIGURACIÓN: edita aquí tus datos, medidas y fotos
// ============================================================
const SITE = {
  contact: {
    email: "jorgejtrueba@gmail.com",
    phone: "+34 600 291 065",      // se muestra tal cual y abre WhatsApp (el enlace se calcula solo)
    instagram: "jorgejtrueba",        // sin la @
    // Clave pública de Web3Forms (web3forms.com, gratis; se pide con el email de destino).
    // Mientras esté vacía, el formulario abre el correo del visitante con el mensaje ya escrito.
    formKey: "cd69370d-4f57-4218-832f-cb1207d9e153",
  },

  // Medidas y tallas: se editan en CC_DATA (js/compcard.js)

  // Fotos de la comp card (assets/img/compcard/, originales en comp-card/)
  compCardPhotos: { bg: "cc-bg", p1: "cc-p1", p2: "cc-p2", p3: "cc-p3" },

  // Fotos: nombre base dentro de assets/img/<carpeta>/ (sin extensión).
  // Cada foto tiene: nombre.webp/.jpg (grande) y nombre-thumb.webp/.jpg (miniatura)
  portfolio: [
    "portfolio-08", "portfolio-07", "portfolio-03", "portfolio-05", "portfolio-02",
    "portfolio-04", "portfolio-06", "portfolio-01",
  ],
  polaroids: [
    "polaroid-04", "polaroid-05", "polaroid-02", "polaroid-03", "polaroid-01",
  ],
};

// ============================================================
//  IDIOMA
// ============================================================
const LANG_KEY = "lang";
let currentLang = "en";

function t(key) {
  return translations[currentLang][key] ?? translations.en[key] ?? key;
}

function setLanguage(lang) {
  if (!translations[lang]) lang = "en";
  currentLang = lang;
  document.documentElement.lang = lang;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPh);
  });
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === lang);
    btn.setAttribute("aria-pressed", btn.dataset.lang === lang);
  });

  renderStats();
  renderCompCard();
  renderContact();

  try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
}

function initialLanguage() {
  // ?lang=es en la URL tiene prioridad (útil para mandar el enlace en español)
  const fromUrl = new URLSearchParams(location.search).get("lang");
  if (fromUrl) return fromUrl;
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved) return saved;
  } catch (e) {}
  return "en";
}

// ============================================================
//  RENDER
// ============================================================
function renderStats() {
  const list = document.getElementById("stats");
  if (!list) return;   // el diseño principal no la muestra
  list.innerHTML = compCardRows().concat(heroExtraRows())
    .map((r) => `<div><dt>${r.label}</dt><dd>${r.value}</dd></div>`)
    .join("");
}

const ICONS = {
  email: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 7 8.5-7"/></svg>',
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-11.9 7L4 20l1.5-4A8 8 0 1 1 20 11.5Z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2Z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6"/></svg>',
};

function renderContact() {
  const c = SITE.contact;
  const items = [
    { icon: "email", label: t("contact.email"), text: c.email, href: `mailto:${c.email}` },
    { icon: "phone", label: t("contact.phone"), text: c.phone, href: `https://wa.me/${c.phone.replace(/\D/g, "")}` },
    { icon: "instagram", label: t("contact.instagram"), text: `@${c.instagram}`, href: `https://instagram.com/${c.instagram}` },
  ];
  document.getElementById("contactList").innerHTML = items
    .map((i) => `<li><a href="${i.href}"${i.href.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>
      <span class="ci-icon">${ICONS[i.icon]}</span>
      <span class="ci-text"><span class="ci-label">${i.label}</span><span class="ci-value">${i.text}</span></span></a></li>`)
    .join("");
}

function initContactForm() {
  const form = document.getElementById("contactForm");
  if (!form) return;
  const status = document.getElementById("formStatus");
  const btn = form.querySelector("button[type=submit]");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const name = (d.get("name") || "").trim(), email = (d.get("email") || "").trim(), message = (d.get("message") || "").trim();
    status.className = "form-status";
    if (d.get("botcheck")) return;                       // spam
    if (!name || !message || !/^\S+@\S+\.\S+$/.test(email)) {
      status.textContent = t("form.invalid"); status.classList.add("error"); return;
    }
    const subject = `[Web] ${d.get("topic")} – ${name}`;
    if (!SITE.contact.formKey) {                         // sin clave: abre el correo del visitante
      location.href = `mailto:${SITE.contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message + "\n\n" + name + " <" + email + ">")}`;
      return;
    }
    btn.disabled = true; status.textContent = t("form.sending");
    try {
      const r = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ access_key: SITE.contact.formKey, subject, name, email, message, topic: d.get("topic") }),
      });
      const j = await r.json();
      if (!j.success) throw new Error();
      form.reset(); status.textContent = t("form.ok"); status.classList.add("ok");
    } catch (err) {
      status.textContent = t("form.err"); status.classList.add("error");
    }
    btn.disabled = false;
  });
}

function renderGallery(containerId, folder, names) {
  const container = document.getElementById(containerId);
  container.innerHTML = names
    .map((name, i) => {
      const base = `assets/img/${folder}/${name}`;
      return `
        <button type="button" class="gallery-item" data-index="${i}" aria-label="Open photo ${i + 1}">
          <picture>
            <source srcset="${base}-thumb.webp" type="image/webp">
            <img src="${base}-thumb.jpg" alt="Jorge Jiménez Trueba – ${folder} ${i + 1}" loading="lazy">
          </picture>
        </button>`;
    })
    .join("");

  const fullImages = names.map((name) => `assets/img/${folder}/${name}.webp`);
  container.querySelectorAll(".gallery-item").forEach((item) => {
    item.addEventListener("click", () => openLightbox(fullImages, Number(item.dataset.index)));
  });
}

// ============================================================
//  LIGHTBOX
// ============================================================
const lightbox = document.getElementById("lightbox");
const lbImg = lightbox.querySelector(".lb-img");
const lbCount = lightbox.querySelector(".lb-count");
let lbImages = [];
let lbIndex = 0;

function showLightboxImage() {
  lbImg.src = lbImages[lbIndex];
  lbCount.textContent = `${lbIndex + 1} / ${lbImages.length}`;
}

function openLightbox(images, index) {
  lbImages = images;
  lbIndex = index;
  showLightboxImage();
  lightbox.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  lightbox.hidden = true;
  document.body.style.overflow = "";
}

function stepLightbox(dir) {
  lbIndex = (lbIndex + dir + lbImages.length) % lbImages.length;
  showLightboxImage();
}

lightbox.querySelector(".lb-close").addEventListener("click", closeLightbox);
lightbox.querySelector(".lb-prev").addEventListener("click", () => stepLightbox(-1));
lightbox.querySelector(".lb-next").addEventListener("click", () => stepLightbox(1));
lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });

document.addEventListener("keydown", (e) => {
  if (lightbox.hidden) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowLeft") stepLightbox(-1);
  if (e.key === "ArrowRight") stepLightbox(1);
});

// Swipe en móvil
let touchStartX = 0;
lightbox.addEventListener("touchstart", (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
lightbox.addEventListener("touchend", (e) => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 50) stepLightbox(dx < 0 ? 1 : -1);
});

// ============================================================
//  MENÚ MÓVIL + HEADER
// ============================================================
const header = document.querySelector(".header");
const menuToggle = document.getElementById("menuToggle");

menuToggle.addEventListener("click", () => {
  const open = header.classList.toggle("menu-open");
  menuToggle.setAttribute("aria-expanded", open);
});
document.querySelectorAll(".nav a").forEach((a) =>
  a.addEventListener("click", () => {
    header.classList.remove("menu-open");
    menuToggle.setAttribute("aria-expanded", false);
  })
);

window.addEventListener("scroll", () => {
  header.classList.toggle("scrolled", window.scrollY > 10);
}, { passive: true });

// ============================================================
//  INICIO
// ============================================================
document.querySelectorAll(".lang-btn").forEach((btn) =>
  btn.addEventListener("click", () => setLanguage(btn.dataset.lang))
);

initCompCard();
initContactForm();
renderGallery("portfolioGallery", "portfolio", SITE.portfolio);
renderGallery("polaroidsGallery", "polaroids", SITE.polaroids);
setLanguage(initialLanguage());
document.getElementById("year").textContent = new Date().getFullYear();
