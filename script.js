const KATEGORI = ["Kuliner","Perdagangan","Jasa","Kerajinan","Produksi","Peternakan"];
const $ = id => document.getElementById(id);
let kategoriAktif = "";
let batas = 24; // jumlah kartu yang ditampilkan dulu

const isi = v => String(v ?? "").trim() || "Belum tersedia";
// Mencegah teks dari data dibaca sebagai kode HTML
const aman = v => isi(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const sama = (a, b) => String(a ?? "").trim().toLowerCase() === b.toLowerCase();

function kartu(u) {
  const i = DATA_UMKM.indexOf(u);
  return `<article class="kartu">
    ${foto(u)}<span class="label">${aman(u.kategori)}</span>
    <h3>${aman(u.namaUsaha || u.jenis)}</h3>
    <p>Pemilik: ${aman(u.pemilik)}</p>
    ${u.namaUsaha ? `<p>Jenis usaha: ${aman(u.jenis)}</p>` : ""}
    <p>Alamat: ${aman(u.alamat)}</p>
    <button data-id="${i}">Lihat detail</button>
  </article>`;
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
    return `<button data-kat="${k}" class="${aktif ? "aktif" : ""}" aria-pressed="${aktif}">${k} (${n})</button>`;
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
  $("jumlah").textContent = DATA_UMKM.length;
  $("terbaru").innerHTML = [...DATA_UMKM].sort(() => Math.random() - 0.5).slice(0, 3).map(kartu).join("");
  tampilkan();
  if (gagal) $("info").textContent = "Data gagal dimuat. Periksa internet, lalu muat ulang halaman.";
}
mulai();
