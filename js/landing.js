/* Khusus Home: produk populer, tombol scroll, Lenis, animasi GSAP. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lenis = null;

  // Produk populer dari js/products.js (data yang sama dengan Shop), bisa langsung dipilih
  var box = document.getElementById("popularProducts");
  var bar = document.getElementById("selectBar");
  var selectedId = AMR.store.get("selected");
  if (!AMR.findProduct(selectedId)) selectedId = null;
  var popular = PRODUCTS.filter(function (p) { return p.popular; });
  popular = (popular.length ? popular : PRODUCTS).slice(0, 4);

  function renderBar() {
    var p = AMR.findProduct(selectedId);
    bar.hidden = !p;
    if (p) document.getElementById("selectedName").textContent = p.name;
  }
  function renderPopular() {
    box.innerHTML = "";
    popular.forEach(function (p) {
      box.appendChild(AMR.createProductCard(p, {
        selected: p.id === selectedId,
        onSelect: function (x) {
          selectedId = (selectedId === x.id) ? null : x.id;   // klik lagi = batal pilih
          if (selectedId) AMR.store.set("selected", selectedId); else AMR.store.remove("selected");
          renderPopular(); renderBar();
        }
      }));
    });
  }
  renderPopular(); renderBar();

  function go(target) {
    if (lenis) lenis.scrollTo(target, { offset: -68, duration: 1.2 });
    else target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }
  document.querySelectorAll("[data-scroll]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      var t = document.querySelector(a.getAttribute("href"));
      if (!t) return;
      e.preventDefault(); go(t);
    });
  });

  if (reduce || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;
  gsap.registerPlugin(ScrollTrigger);

  if (typeof Lenis !== "undefined") {
    lenis = new Lenis({ duration: 1.1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  gsap.timeline({ defaults: { ease: "power2.out" } })
    .from("#heroTitle", { y: 24, opacity: 0, duration: 0.6 })
    .from("#heroDesc", { y: 16, opacity: 0, duration: 0.5 }, "-=0.25")
    .from("#heroButtons .btn", { y: 14, opacity: 0, duration: 0.4, stagger: 0.1 }, "-=0.2")
    .from("#heroVisual", { y: 30, opacity: 0, duration: 0.8 }, 0.2);

  // Judul per kata. Judul diberi aria-label agar pembaca layar tetap membaca utuh.
  document.querySelectorAll(".split-title").forEach(function (h) {
    var text = h.textContent.trim();
    h.setAttribute("aria-label", text);
    h.textContent = "";
    text.split(/\s+/).forEach(function (w, i, a) {
      var s = document.createElement("span");
      s.className = "word"; s.setAttribute("aria-hidden", "true");
      s.textContent = w + (i < a.length - 1 ? " " : "");
      h.appendChild(s);
    });
    gsap.from(h.querySelectorAll(".word"), {
      opacity: 0, y: 18, duration: 0.5, stagger: 0.08, ease: "power2.out",
      scrollTrigger: { trigger: h, start: "top 85%", toggleActions: "play reverse play reverse" }
    });
  });

  // Efek scroll untuk SEMUA bagian. Bisa berulang saat scroll naik-turun.
  function reveal(targets, vars, trigger, start) {
    gsap.from(targets, Object.assign({
      opacity: 0, y: 24, duration: 0.6, ease: "power2.out",
      scrollTrigger: { trigger: trigger, start: start || "top 88%", toggleActions: "play reverse play reverse" }
    }, vars || {}));
  }

  // Deskripsi di bawah judul section
  document.querySelectorAll(".section__desc").forEach(function (d) { reveal(d, { duration: 0.6, delay: 0.15 }, d); });

  // Kartu langkah dan kartu produk muncul berurutan
  reveal(".step", { stagger: 0.15 }, ".steps");
  reveal(".product", { stagger: 0.1 }, "#popularProducts");

  // Tombol Lihat Semua Produk
  reveal(".section__action .btn", { y: 16 }, ".section__action");

  // Footer
  reveal(".footer__brand, .footer__nav", { stagger: 0.12 }, ".footer", "top 92%");
  reveal(".footer__note", { y: 12 }, ".footer__note", "top 98%");

  // Robot di hero bergerak naik-turun pelan agar terasa hidup
  gsap.to("#heroVisual img", { y: -10, duration: 2.2, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 1.2 });

  // Hitung ulang posisi trigger setelah font dan gambar selesai dimuat
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();
