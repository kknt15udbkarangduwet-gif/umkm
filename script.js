const KATEGORI = ["Kuliner","Perdagangan","Jasa","Kerajinan","Produksi","Peternakan"];
const $ = id => document.getElementById(id);
let kategoriAktif = "";
let batas = 24; // jumlah kartu yang ditampilkan dulu

const isi = v => String(v ?? "").trim() || "Belum tersedia";
// Mencegah teks dari data dibaca sebagai kode HTML
const aman = v => isi(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const sama = (a, b) => String(a ?? "").trim().toLowerCase() === b.toLowerCase();

const IKON = { Kuliner:"🍲", Perdagangan:"🛒", Jasa:"🔧", Kerajinan:"🧺", Produksi:"🏭", Peternakan:"🐐" };
// Mengembalikan [lintang, bujur] hanya jika koordinat valid
const titik = u => {
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/.exec(u.koordinat || "");
  return m && Math.abs(m[1]) <= 90 && Math.abs(m[2]) <= 180 ? [+m[1], +m[2]] : null;
};

function kartu(u) {
  return `<article class="kartu">
    <div class="gambar" data-k="${aman(u.kategori)}"><span aria-hidden="true">${IKON[u.kategori] || "🏪"}</span>${u.foto ? `<img src="${aman(u.foto)}" alt="Foto usaha" loading="lazy">` : "<small>Foto belum tersedia</small>"}</div>
    <div class="isi">
      <span class="label">${aman(u.kategori)}</span>
      <h3>${aman(u.namaUsaha || u.jenis)}</h3>
      <p>${aman(u.pemilik)}<br>${aman(u.alamat)}</p>
      <p>${u.lokasiTerverifikasi === true ? "✅ Lokasi terverifikasi" : "📍 Lokasi belum diverifikasi"}</p>
      <button data-id="${DATA_UMKM.indexOf(u)}">Lihat Detail</button>
    </div>
  </article>`;
}

function statistik() {
  $("statistik").innerHTML = [
    ["🏪", DATA_UMKM.length, "UMKM terdata"],
    ["🗂️", KATEGORI.filter(k => DATA_UMKM.some(u => sama(u.kategori, k))).length, "Kategori terisi"],
    ["📍", DATA_UMKM.filter(titik).length, "Memiliki lokasi GPS"],
    ["✅", DATA_UMKM.filter(u => u.lokasiTerverifikasi === true).length, "Lokasi terverifikasi"]
  ].map(([i, n, ket]) => `<div><span aria-hidden="true">${i}</span><b>${n}</b>${ket}</div>`).join("");
}

function peta() {
  const ada = DATA_UMKM.filter(titik);
  $("infoPeta").textContent = `${ada.length} UMKM sudah dipetakan, ${DATA_UMKM.length - ada.length} belum dipetakan.`;
  $("petaKosong").hidden = ada.length > 0;
  if (!window.L) { $("infoPeta").textContent += " Peta gagal dimuat, periksa internet."; return; }
  $("peta").hidden = false;
  const map = L.map("peta", { scrollWheelZoom: false }).setView([-7.99, 110.5], 11); // hanya pandangan awal, bukan lokasi UMKM
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "&copy; OpenStreetMap" }).addTo(map);
  ada.forEach(u => {
    const isiPopup = document.createElement("div");
    isiPopup.innerHTML = `<b>${aman(u.namaUsaha || u.jenis)}</b><br>${aman(u.pemilik)}<br><button>Lihat Detail</button>`;
    isiPopup.querySelector("button").onclick = () => bukaDetail(u);
    L.marker(titik(u)).addTo(map).bindPopup(isiPopup);
  });
  if (ada.length) map.fitBounds(ada.map(titik), { padding: [30, 30], maxZoom: 16 });
}

function tampilkan() {
  const q = $("cari").value.trim().toLowerCase();
  const hasil = DATA_UMKM.filter(u =>
    (!kategoriAktif || sama(u.kategori, kategoriAktif)) &&
    [u.pemilik, u.namaUsaha, u.alamat, u.jenis].some(v => String(v ?? "").toLowerCase().includes(q)));

  $("daftar").innerHTML = hasil.slice(0, batas).map(kartu).join("");
  $("lagi").hidden = hasil.length <= batas;
  $("judulDaftar").textContent = kategoriAktif ? "UMKM " + kategoriAktif : "Semua UMKM";
  $("info").textContent = !DATA_UMKM.length ? "Belum ada UMKM yang ditampilkan."
    : hasil.length ? `${hasil.length} usaha ditemukan.`
    : "Tidak ada yang cocok. Coba kata lain atau pilih kategori lain.";
  $("bagianTerbaru").hidden = !DATA_UMKM.length || q !== "" || kategoriAktif !== "";

  $("kategori").innerHTML = KATEGORI.map(k => {
    const n = DATA_UMKM.filter(u => sama(u.kategori, k)).length;
    const aktif = k === kategoriAktif;
    return `<button data-kat="${k}" class="${aktif ? "aktif" : ""}" aria-pressed="${aktif}"><span aria-hidden="true">${IKON[k]}</span>${k}<small>${n} usaha</small></button>`;
  }).join("");
}

function bukaDetail(u) {
  // Urutan: tautan asli, lalu koordinat, lalu pencarian berdasarkan alamat
  let tujuan = "";
  if (/^https:\/\//.test(u.linkMaps || "")) tujuan = u.linkMaps;
  else {
    const cari = u.koordinat || (u.alamat ? `${u.alamat.split(",")[0]}, Karangduwet, Paliyan, Gunungkidul` : "");
    if (cari) tujuan = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(cari);
  }
  const lokasi = u.lokasiTerverifikasi === true ? "Lokasi Sudah Diverifikasi" : "Lokasi Belum Diverifikasi";
  const baris = {
    "Nama pemilik": u.pemilik, "Nama usaha": u.namaUsaha, "Jenis usaha": u.jenis,
    "Alamat": u.alamat, "Kategori": u.kategori, "Status usaha": u.statusUsaha || "Belum dikonfirmasi",
    "Status verifikasi lokasi": lokasi,
    "No. PRT": u.noPrt, "Sertifikat halal": u.halal, "Keterangan": u.keterangan, ...u.lainnya
  };
  $("detail").innerHTML = `<h2>${aman(u.namaUsaha || u.jenis)}</h2>
    ${foto(u)}<dl>${Object.entries(baris).map(([k, v]) => `<dt>${aman(k)}</dt><dd>${aman(v)}</dd>`).join("")}</dl>
    <div class="aksi">
      ${tujuan ? `<a class="tombol" target="_blank" rel="noopener" href="${aman(tujuan)}">Lihat Lokasi di Google Maps</a>` : "<p>Lokasi Belum Diverifikasi</p>"}
      <button data-tutup>Tutup</button>
    </div>`;
  $("detail").showModal();
}

document.addEventListener("click", e => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.dataset.id) bukaDetail(DATA_UMKM[t.dataset.id]);
  if (t.dataset.kat) {
    // klik kategori yang sama sekali lagi = tampilkan semua
    kategoriAktif = kategoriAktif === t.dataset.kat ? "" : t.dataset.kat;
    batas = 24;
    tampilkan();
    $("judulDaftar").scrollIntoView({ behavior: "smooth" });
  }
  if (t.id === "lagi") { batas += 24; tampilkan(); }
  if ("tutup" in t.dataset) $("detail").close();
});
$("cari").addEventListener("input", () => { batas = 24; tampilkan(); });

const foto = u => u.foto ? `<img class="foto" src="${aman(u.foto)}" alt="Foto usaha" loading="lazy">` : "";

async function mulai() {
  let gagal = false;
  if (SUPABASE_URL) { // data dari database; data.js hanya dipakai sebelum Supabase diisi
    DATA_UMKM.length = 0;
    try {
      const { data, error } = await db.from("umkm").select("*").eq("publikasi", "published").order("id");
      if (error) throw error;
      DATA_UMKM.push(...data.map(r => ({ ...r, namaUsaha: r.nama_usaha, statusUsaha: r.status_usaha,
        lokasiTerverifikasi: r.terverifikasi, linkMaps: r.link_maps, foto: r.foto_url })));
    } catch (e) { gagal = true; }
  }
  statistik();
  peta();
  $("terbaru").innerHTML = [...DATA_UMKM].sort(() => Math.random() - 0.5).slice(0, 4).map(kartu).join("");
  tampilkan();
  if (gagal) $("info").textContent = "Data gagal dimuat. Periksa internet, lalu muat ulang halaman.";
}
mulai();
$("cari").addEventListener("keydown", e => { if (e.key === "Enter") { e.target.blur(); $("semua").scrollIntoView(); } });
