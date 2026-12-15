/* Kode bersama untuk semua halaman: navbar, footer, penyimpanan, kartu produk. */
(function () {
  "use strict";
  var C = window.AMR_CONFIG;

  /* Penyimpanan sederhana di browser (agar pilihan produk terbawa antar halaman) */
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem("amr_" + k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem("amr_" + k, JSON.stringify(v)); } catch (e) {} },
    remove: function (k) { try { localStorage.removeItem("amr_" + k); } catch (e) {} }
  };

  function findProduct(id) { return PRODUCTS.filter(function (p) { return p.id === id; })[0] || null; }
  function categoryLabel(id) { var c = CATEGORIES.filter(function (x) { return x.id === id; })[0]; return c ? c.label : ""; }
  function formatPrice(n) { return "Rp " + Number(n).toLocaleString("id-ID"); }

  var ICONS = {
    "fruit-vegetable": '<circle cx="12" cy="14" r="7"/><path d="M12 7c0-2 1-3 3-4"/>',
    "beverage": '<path d="M9 3h6M10 3v4l-2 3v10a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V10l-2-3V3"/>',
    "snacks": '<path d="M6 4h12l-1 16H7z"/><path d="M6 8h12"/>',
    "groceries": '<path d="M3 8l9-5 9 5v10l-9 4-9-4z"/><path d="M3 8l9 5 9-5M12 13v9"/>',
    "household": '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'
  };
  function iconSvg(cat) {
    return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[cat] || "") + "</svg>";
  }

  /* Kartu produk. opts.onSelect dipakai di halaman Shop. */
  function createProductCard(p, opts) {
    opts = opts || {};
    var card = document.createElement("article");
    card.className = "product" + (opts.selected ? " product--selected" : "");

    var img = document.createElement("div");
    img.className = "product__img";
    if (p.image) {
      var im = document.createElement("img");
      im.src = p.image; im.alt = p.name; im.loading = "lazy";
      im.onerror = function () { im.remove(); img.innerHTML = iconSvg(p.category); };
      img.appendChild(im);
    } else { img.innerHTML = iconSvg(p.category); }
    card.appendChild(img);

    var body = document.createElement("div");
    body.className = "product__body";
    function line(cls, text) { var e = document.createElement("p"); e.className = cls; e.textContent = text; body.appendChild(e); }
    line("product__cat", categoryLabel(p.category));
    line("product__name", p.name);
    line("product__price", formatPrice(p.price));
    line("product__loc", "Rak " + p.shelf);
    if (opts.onSelect) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn " + (opts.selected ? "btn--primary" : "btn--outline") + " btn--block";
      b.textContent = opts.selected ? "Terpilih" : "Pilih Produk";
      b.setAttribute("aria-pressed", String(!!opts.selected));
      b.addEventListener("click", function () { opts.onSelect(p); });
      body.appendChild(b);
    }
    card.appendChild(body);
    return card;
  }

  /* Navbar dan footer (sama di semua halaman) */
  var LOGO = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11h10.2L20 7H6.2"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/></svg>';
  var PAGES = [["home", "index.html", "Home"], ["shop", "shop.html", "Shop"], ["tracking", "tracking.html", "Tracking"]];
  var current = document.body.getAttribute("data-page");
  var links = PAGES.map(function (p) {
    var on = p[0] === current || (current === "confirmation" && p[0] === "shop");
    return '<a href="' + p[1] + '"' + (on ? ' class="active" aria-current="page"' : "") + ">" + p[2] + "</a>";
  }).join("");

  var header = document.getElementById("siteHeader");
  if (header) {
    header.innerHTML =
      '<header class="navbar"><div class="container navbar__inner">' +
      '<a href="index.html" class="logo" aria-label="AMR Shop - Home">' + LOGO + "<span>AMR Shop</span></a>" +
      '<button class="nav-toggle" id="navToggle" aria-label="Buka menu" aria-expanded="false" aria-controls="navMenu"><span></span><span></span><span></span></button>' +
      '<nav id="navMenu" class="nav-menu" aria-label="Navigasi utama">' + links +
      '<span class="status-pill">' + (C.simulationMode ? "Mode Simulasi" : "Robot Terhubung") + "</span></nav></div></header>";
    var t = document.getElementById("navToggle"), m = document.getElementById("navMenu");
    t.addEventListener("click", function () {
      var open = m.classList.toggle("open");
      t.setAttribute("aria-expanded", String(open));
    });
  }

  var footer = document.getElementById("siteFooter");
  if (footer) {
    footer.innerHTML =
      '<footer class="footer"><div class="container footer__inner"><div class="footer__brand">' +
      '<a href="index.html" class="logo">' + LOGO + "<span>AMR Shop</span></a>" +
      "<p>Pilih produknya, robot asisten belanja akan mengantarmu ke lokasinya di supermarket.</p></div>" +
      '<nav class="footer__nav" aria-label="Navigasi footer">' + links.replace(/ class="active" aria-current="page"/, "") + "</nav></div>" +
      '<div class="container footer__note">Prototipe proyek PjBL kelompok P02-4, Teknik Elektro Otomasi. Status robot saat ini masih berupa simulasi.</div></footer>';
  }

  window.AMR = { store: store, findProduct: findProduct, categoryLabel: categoryLabel, formatPrice: formatPrice, createProductCard: createProductCard };
})();
