/* Halaman Shop: filter kategori, pencarian, pilih satu produk. */
(function () {
  "use strict";
  var category = "all", query = "";
  var grid = document.getElementById("productGrid");
  var chips = document.getElementById("categoryChips");
  var bar = document.getElementById("selectBar");
  var selectedId = AMR.store.get("selected");
  if (!AMR.findProduct(selectedId)) selectedId = null;

  function renderChips() {
    chips.innerHTML = "";
    [{ id: "all", label: "Semua Produk" }].concat(CATEGORIES).forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "chip" + (c.id === category ? " chip--on" : "");
      b.textContent = c.label; b.setAttribute("aria-pressed", String(c.id === category));
      b.addEventListener("click", function () { category = c.id; renderChips(); renderProducts(); });
      chips.appendChild(b);
    });
  }

  function renderBar() {
    var p = AMR.findProduct(selectedId);
    bar.hidden = !p;
    if (p) document.getElementById("selectedName").textContent = p.name;
  }

  function renderProducts() {
    grid.innerHTML = "";
    var q = query.toLowerCase();
    var items = PRODUCTS.filter(function (p) {
      var okCat = category === "all" || p.category === category;
      var okQ = !q || (p.name + " " + p.shelf + " " + AMR.categoryLabel(p.category)).toLowerCase().indexOf(q) !== -1;
      return okCat && okQ;
    });
    if (!items.length) {
      var e = document.createElement("p"); e.className = "card empty"; e.textContent = "Produk tidak ditemukan. Coba kata kunci atau kategori lain.";
      grid.appendChild(e); return;
    }
    items.forEach(function (p) {
      grid.appendChild(AMR.createProductCard(p, {
        selected: p.id === selectedId,
        onSelect: function (x) {
          selectedId = (selectedId === x.id) ? null : x.id;   // klik lagi = batal pilih
          if (selectedId) AMR.store.set("selected", selectedId); else AMR.store.remove("selected");
          renderProducts(); renderBar();
        }
      }));
    });
  }

  document.getElementById("searchInput").addEventListener("input", function (e) { query = e.target.value.trim(); renderProducts(); });
  renderChips(); renderProducts(); renderBar();
})();
