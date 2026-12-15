/* =========================================================
   Novaup — comportamiento compartido
   ========================================================= */

// Número de WhatsApp de la empresa (+54 11 7309-1663).
// En Argentina, wa.me necesita el 9 después del 54 para celulares.
const WHATSAPP_NUMBER = "5491173091663";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Links de WhatsApp ----------
   Cualquier elemento con data-wa="mensaje" se convierte en link a WhatsApp
   con ese mensaje ya escrito. */
document.querySelectorAll("[data-wa]").forEach((el) => {
  const text = el.dataset.wa ? `?text=${encodeURIComponent(el.dataset.wa)}` : "";
  el.setAttribute("href", `https://wa.me/${WHATSAPP_NUMBER}${text}`);
  el.setAttribute("target", "_blank");
  el.setAttribute("rel", "noopener");
});

/* ---------- Scroll suave (Lenis) ---------- */
let lenis = null;
if (!reduceMotion && window.Lenis) {
  lenis = new Lenis({ duration: 1.25, easing: (t) => 1 - Math.pow(1 - t, 3.5), smoothWheel: true });
  const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}

const header = document.querySelector(".site-header");
const headerOffset = () => -(header ? header.offsetHeight - 2 : 0);

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (e) => {
    const id = link.getAttribute("href");
    const target = id === "#" || id === "#inicio" ? document.body : document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    closeMenu();
    if (lenis) {
      lenis.scrollTo(target === document.body ? 0 : target, { offset: headerOffset(), duration: 1.4 });
    } else {
      const top = target === document.body ? 0 : target.getBoundingClientRect().top + window.scrollY + headerOffset();
      window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
    }
  });
});

/* ---------- Header: fondo al scrollear + link activo ---------- */
const onScroll = () => header && header.classList.toggle("scrolled", window.scrollY > 40);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

const navLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
const sections = navLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
if ("IntersectionObserver" in window && sections.length) {
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${entry.target.id}`));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach((s) => spy.observe(s));
}

/* ---------- Menú mobile ---------- */
const menuBtn = document.querySelector(".menu-toggle");
const menu = document.querySelector(".nav-links");
function closeMenu() {
  if (!menu) return;
  menu.classList.remove("open");
  menuBtn && menuBtn.setAttribute("aria-expanded", "false");
}
menuBtn && menuBtn.addEventListener("click", () => {
  const open = menu.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.innerHTML = open ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
});

/* ---------- Animación de aparición ---------- */
const reveals = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !reduceMotion) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("visible"); io.unobserve(entry.target); }
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add("visible"));
}

/* ---------- Galería: flechas ----------
   La flecha izquierda aparece recién cuando ya pasaste la primera imagen;
   la derecha se oculta al llegar al final. */
const track = document.querySelector(".gallery-track");
const prevBtn = document.querySelector(".gallery-prev");
const nextBtn = document.querySelector(".gallery-next");
if (track && prevBtn && nextBtn) {
  const step = () => {
    const item = track.querySelector(".gallery-item");
    return item ? item.offsetWidth + parseFloat(getComputedStyle(track).columnGap || 18) : 300;
  };
  const updateArrows = () => {
    const max = track.scrollWidth - track.clientWidth;
    prevBtn.classList.toggle("is-hidden", track.scrollLeft <= 4);
    nextBtn.classList.toggle("is-hidden", track.scrollLeft >= max - 4);
  };
  prevBtn.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
  nextBtn.addEventListener("click", () => track.scrollBy({ left: step(), behavior: "smooth" }));
  track.addEventListener("scroll", updateArrows, { passive: true });
  window.addEventListener("resize", updateArrows);
  window.addEventListener("load", updateArrows);
  updateArrows();
}

/* ---------- Galería: imagen expandida (lightbox) ---------- */
const items = [...document.querySelectorAll(".gallery-item")];
if (items.length) {
  const lb = document.createElement("div");
  lb.className = "lightbox";
  lb.setAttribute("role", "dialog");
  lb.setAttribute("aria-modal", "true");
  lb.setAttribute("aria-label", "Imagen ampliada");
  lb.innerHTML = `
    <button class="lb-btn lb-close" aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button>
    <button class="lb-btn lb-prev" aria-label="Anterior"><i class="fa-solid fa-chevron-left"></i></button>
    <img alt="">
    <button class="lb-btn lb-next" aria-label="Siguiente"><i class="fa-solid fa-chevron-right"></i></button>
    <span class="lb-count"></span>`;
  document.body.appendChild(lb);
  const img = lb.querySelector("img");
  const count = lb.querySelector(".lb-count");
  let current = 0;
  let lastFocus = null;

  const show = (i) => {
    current = (i + items.length) % items.length;
    const src = items[current].dataset.full || items[current].querySelector("img").src;
    const alt = items[current].querySelector("img").alt;
    img.classList.add("swap");
    const pre = new Image();
    pre.onload = pre.onerror = () => { img.src = src; img.alt = alt; img.classList.remove("swap"); };
    pre.src = src;
    count.textContent = `${current + 1} / ${items.length}`;
  };
  const open = (i) => {
    lastFocus = document.activeElement;
    show(i);
    lb.classList.add("open");
    document.body.style.overflow = "hidden";
    lenis && lenis.stop();
    lb.querySelector(".lb-close").focus();
  };
  const close = () => {
    lb.classList.remove("open");
    document.body.style.overflow = "";
    lenis && lenis.start();
    lastFocus && lastFocus.focus();
  };

  items.forEach((item, i) => item.addEventListener("click", () => open(i)));
  lb.querySelector(".lb-close").addEventListener("click", close);
  lb.querySelector(".lb-prev").addEventListener("click", (e) => { e.stopPropagation(); show(current - 1); });
  lb.querySelector(".lb-next").addEventListener("click", (e) => { e.stopPropagation(); show(current + 1); });
  lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
  document.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(current - 1);
    if (e.key === "ArrowRight") show(current + 1);
  });
  // Deslizar con el dedo en el celular
  let startX = null;
  lb.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    startX = null;
  });
}

/* ---------- Opiniones: carrusel infinito ----------
   Se duplican las tarjetas para que el loop no tenga cortes.
   La velocidad se calcula según el largo: ~28px por segundo (lento, para poder leer). */
document.querySelectorAll(".marquee-track").forEach((mt) => {
  if (reduceMotion) return;
  [...mt.children].forEach((card) => {
    const clone = card.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    mt.appendChild(clone);
  });
  const setSpeed = () => {
    const half = mt.scrollWidth / 2;
    mt.style.setProperty("--marquee-duration", `${Math.round(half / 28)}s`);
  };
  setSpeed();
  window.addEventListener("resize", setSpeed);
});

/* ---------- Preguntas frecuentes (acordeón) ---------- */
document.querySelectorAll(".faq-item").forEach((item) => {
  const q = item.querySelector(".faq-q");
  q.addEventListener("click", () => {
    const isOpen = item.classList.toggle("open");
    q.setAttribute("aria-expanded", String(isOpen));
    document.querySelectorAll(".faq-item.open").forEach((other) => {
      if (other !== item) { other.classList.remove("open"); other.querySelector(".faq-q").setAttribute("aria-expanded", "false"); }
    });
  });
});

/* ---------- Año del footer ---------- */
document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
