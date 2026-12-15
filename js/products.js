/*Data produk.
   shelf  : kode rak (huruf = zona A-E, angka = baris 1 atau 2)
   image  : isi dengan path gambar, contoh "assets/products/apel.png". Kosong = ikon kategori.
   popular: true = tampil di Produk Populer pada Home */
var CATEGORIES = [
  { id: "fruit-vegetable", label: "Buah & Sayur" },
  { id: "beverage", label: "Minuman" },
  { id: "snacks", label: "Camilan" },
  { id: "groceries", label: "Bahan Pokok" },
  { id: "household", label: "Rumah Tangga" }
];

var ZONES = { A: "fruit-vegetable", B: "beverage", C: "snacks", D: "groceries", E: "household" };

var PRODUCTS = [
  { id: "p01", name: "Apel Fuji 500 g", price: 45000, category: "fruit-vegetable", shelf: "A1", image: "assets/products/apel.png", popular: true },
  { id: "p02", name: "Tomat Segar 500 g", price: 10000, category: "fruit-vegetable", shelf: "A2", image: "assets/products/tomat.png" },
  { id: "p03", name: "Air Mineral 600 ml", price: 4000, category: "beverage", shelf: "B1", image: "assets/products/mineral.png", popular: true },
  { id: "p04", name: "Teh Kotak", price: 5000, category: "beverage", shelf: "B2", image: "assets/products/teh.png" },
  { id: "p05", name: "Keripik", price: 15000, category: "snacks", shelf: "C1", image: "assets/products/keripik.png", popular: true },
  { id: "p06", name: "Biskuit", price: 9500, category: "snacks", shelf: "C2", image: "assets/products/biskuit.png" },
  { id: "p07", name: "Beras 5 kg", price: 75000, category: "groceries", shelf: "D1", image: "assets/products/beras.png", popular: true },
  { id: "p08", name: "Minyak Goreng 1 L", price: 19000, category: "groceries", shelf: "D2", image: "assets/products/minyakgoreng.png" },
  { id: "p09", name: "Sabun Mandi", price: 20000, category: "household", shelf: "E1", image: "assets/products/sabun.png" },
  { id: "p10", name: "Detergen", price: 19000, category: "household", shelf: "E2", image: "assets/products/detergen.png" }
];
