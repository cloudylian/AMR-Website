/* Halaman Konfirmasi: robot TIDAK bergerak di sini. Permintaan baru dibuat saat tombol Konfirmasi ditekan. */
(function () {
  "use strict";
  var box = document.getElementById("confirmBox");
  var p = AMR.findProduct(AMR.store.get("selected"));

  if (!p) {
    box.innerHTML = '<div class="card empty"><p>Belum ada produk yang dipilih.</p><a href="shop.html" class="btn btn--primary">Kembali ke Shop</a></div>';
    return;
  }

  var card = document.createElement("div");
  card.className = "card";
  var info = document.createElement("dl");
  info.className = "info";
  [["Produk", p.name], ["Kategori", AMR.categoryLabel(p.category)], ["Harga", AMR.formatPrice(p.price)], ["Lokasi tujuan", "Rak " + p.shelf]].forEach(function (r) {
    var d = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = r[0]; dd.textContent = r[1]; d.appendChild(dt); d.appendChild(dd); info.appendChild(d);
  });
  card.appendChild(info);

  var actions = document.createElement("div");
  actions.className = "actions";
  var back = document.createElement("a");
  back.href = "shop.html"; back.className = "btn btn--outline"; back.textContent = "Kembali ke Shop";
  var ok = document.createElement("button");
  ok.type = "button"; ok.className = "btn btn--primary"; ok.textContent = "Konfirmasi Permintaan";
  var msg = document.createElement("p");
  msg.className = "message"; msg.setAttribute("role", "alert");
  ok.addEventListener("click", function () {
    // Validasi: produk harus ada dan punya rak yang valid
    if (!AMR.findProduct(p.id) || !/^[A-E][12]$/.test(p.shelf)) { msg.textContent = "Permintaan belum bisa dikirim: lokasi produk tidak valid."; return; }
    AMR.store.set("request", { productId: p.id, createdAt: Date.now() });
    window.location.href = "tracking.html";
  });
  actions.appendChild(back); actions.appendChild(ok);
  card.appendChild(actions); card.appendChild(msg);
  box.appendChild(card);
})();
