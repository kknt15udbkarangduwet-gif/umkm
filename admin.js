const $ = id => document.getElementById(id);
const F = $("formUmkm");
const KOLOM = ["pemilik","nama_usaha","jenis","kategori","alamat","koordinat","link_maps","status_usaha","publikasi"];
let semua = [], edit = null;
const aman = v => String(v ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pesan = t => { $("pesan").textContent = t; $("pesan").scrollIntoView({ block: "nearest" }); };
const namaFile = url => url.split("/foto/")[1];

async function cekLogin() {
  const { data: { session } } = await db.auth.getSession();
  let admin = false;
  if (session) {
    const cek = await db.rpc("is_admin");
    if (cek.error) return pesan("Gagal memeriksa admin: " + cek.error.message);
    admin = cek.data === true;
    if (!admin) { await db.auth.signOut(); pesan("Akun ini belum terdaftar sebagai admin."); }
  }
  $("masuk").hidden = admin;
  $("panel").hidden = !admin;
  if (admin) muat();
}

async function muat() {
  const { data, error } = await db.from("umkm").select("*").order("id", { ascending: false });
  if (error) return pesan("Gagal memuat data: " + error.message);
  semua = data;
  daftar();
}

function daftar() {
  const q = $("cariAdmin").value.toLowerCase();
  $("list").innerHTML = semua.filter(u => [u.pemilik, u.nama_usaha, u.jenis, u.alamat].join(" ").toLowerCase().includes(q))
    .map(u => `<article class="kartu"><span class="label">${aman(u.publikasi)}</span>
      <h3>${aman(u.nama_usaha || u.jenis)}</h3><p>${aman(u.pemilik)} · ${aman(u.alamat)}</p>
      <div class="aksi"><button data-edit="${u.id}">Edit</button><button data-hapus="${u.id}">Hapus</button></div></article>`).join("");
}

function bukaForm(u) {
  edit = u;
  F.reset();
  KOLOM.forEach(k => { if (u) F[k].value = u[k] ?? ""; });
  F.terverifikasi.value = String(u?.terverifikasi === true);
  $("judulForm").textContent = u ? "Edit UMKM" : "Tambah UMKM";
  F.hidden = false;
  F.scrollIntoView();
}

// Foto diperkecil agar hemat kuota dan penyimpanan
async function kecilkan(file) {
  const img = await createImageBitmap(file);
  const s = Math.min(1, 1200 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = img.width * s; c.height = img.height * s;
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return new Promise(ok => c.toBlob(ok, "image/jpeg", 0.8));
}

F.onsubmit = async e => {
  e.preventDefault();
  const d = {};
  KOLOM.forEach(k => d[k] = F[k].value.trim());
  d.terverifikasi = F.terverifikasi.value === "true";
  if (d.koordinat && !/^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(d.koordinat)) return pesan("Format koordinat: lintang,bujur");
  if (d.link_maps && !d.link_maps.startsWith("https://")) return pesan("Tautan Maps harus diawali https://");
  $("simpan").disabled = true;
  try {
    const file = F.foto.files[0];
    if (file) {
      const nama = Date.now() + ".jpg";
      const up = await db.storage.from("foto").upload(nama, await kecilkan(file), { contentType: "image/jpeg" });
      if (up.error) throw up.error;
      d.foto_url = db.storage.from("foto").getPublicUrl(nama).data.publicUrl;
    }
    d.updated_at = new Date().toISOString();
    const q = edit ? db.from("umkm").update(d).eq("id", edit.id) : db.from("umkm").insert(d);
    const { data, error } = await q.select();
    if (error || !data.length) throw error || new Error("Tidak ada akses");
    if (file && edit?.foto_url) await db.storage.from("foto").remove([namaFile(edit.foto_url)]);
    F.hidden = true;
    pesan("Data tersimpan.");
    muat();
  } catch (err) { pesan("Gagal menyimpan: " + err.message); }
  $("simpan").disabled = false;
};

$("gps").onclick = () => {
  if (!navigator.geolocation) return pesan("Perangkat tidak mendukung GPS.");
  pesan("Mengambil lokasi...");
  navigator.geolocation.getCurrentPosition(
    p => { F.koordinat.value = `${p.coords.latitude.toFixed(6)},${p.coords.longitude.toFixed(6)}`;
      pesan(`Lokasi terisi, akurasi sekitar ${Math.round(p.coords.accuracy)} meter.`); },
    () => pesan("Lokasi gagal diambil. Aktifkan GPS dan izinkan akses lokasi."),
    { enableHighAccuracy: true, timeout: 20000 });
};

$("list").onclick = async e => {
  const { edit: id, hapus } = e.target.dataset;
  if (id) bukaForm(semua.find(u => u.id == id));
  if (hapus) {
    const u = semua.find(x => x.id == hapus);
    if (!confirm(`Hapus permanen data ${u.pemilik}?`)) return;
    const { data, error } = await db.from("umkm").delete().eq("id", u.id).select();
    if (error || !data.length) return pesan("Gagal menghapus.");
    if (u.foto_url) await db.storage.from("foto").remove([namaFile(u.foto_url)]);
    pesan("Data dihapus."); muat();
  }
};

$("masuk").onsubmit = async e => {
  e.preventDefault();
  const f = e.target, tombol = f.querySelector("button");
  tombol.disabled = true;
  tombol.textContent = "Memproses...";
  pesan("Menghubungi Supabase...");
  try {
    const { error } = await db.auth.signInWithPassword({ email: f.email.value.trim(), password: f.sandi.value });
    if (error) throw error;
    pesan("");
    await cekLogin();
  } catch (err) { pesan("Login gagal: " + err.message); }
  tombol.disabled = false;
  tombol.textContent = "Masuk";
};
$("sandiBaru").onsubmit = async e => {
  e.preventDefault();
  const { error } = await db.auth.updateUser({ password: e.target.sandi.value });
  pesan(error ? "Gagal: " + error.message : "Kata sandi diganti.");
  if (!error) { e.target.reset(); e.target.hidden = true; }
};
$("tambah").onclick = () => bukaForm(null);
$("batal").onclick = () => F.hidden = true;
$("gantiSandi").onclick = () => $("sandiBaru").hidden = !$("sandiBaru").hidden;
$("keluar").onclick = async () => { await db.auth.signOut(); location.reload(); };
$("cariAdmin").oninput = daftar;

if (db) cekLogin();
else pesan("Supabase belum dikonfigurasi. Isi config.js sesuai README.");
window.onerror = m => pesan("Error: " + m);
