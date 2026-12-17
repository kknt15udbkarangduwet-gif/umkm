# Direktori UMKM Kalurahan Karangduwet
- `index.html`: halaman publik (alamat ini yang dijadikan QR Code)
- `admin.html`: dashboard admin Kalurahan
- `config.js`: sambungan Supabase. `supabase.sql`: pembuatan database dan data awal
- `data.js`: cadangan data Excel, hanya dipakai selama `config.js` masih kosong

## A. Pemasangan (sekali saja)
1. Buat akun supabase.com memakai **email resmi Kalurahan**, lalu buat project.
2. Buka SQL Editor, tempel seluruh isi `supabase.sql`, klik Run.
3. Di pengaturan Authentication, **matikan pendaftaran pengguna baru** (Allow new users to sign up).
4. Authentication > Users > Add user: isi email dan kata sandi admin, centang konfirmasi otomatis.
5. Jadikan admin, lewat SQL Editor (ganti emailnya):
   `insert into public.admins select id from auth.users where email = 'admin@contoh.id';`
6. Salin Project URL dan anon/publishable key ke `config.js`. **Jangan pakai service_role/secret key.**
7. Unggah semua file ke GitHub Pages atau hosting HTTPS lain (GPS butuh HTTPS). Sebaiknya akun GitHub juga milik Kalurahan.

## B. Panduan admin
- **Login:** buka `alamat-website/admin.html`, isi email dan kata sandi. Klik Keluar setelah selesai, terutama di perangkat bersama.
- **Tambah UMKM:** Tambah UMKM, isi formulir, pilih Publikasi, Simpan.
- **Edit:** cari namanya, klik Edit, ubah, Simpan.
- **Lokasi:** berdirilah di tempat usaha, klik "Ambil lokasi GPS saya". Jika akurasi lebih dari 20 meter, ulangi di tempat terbuka. Ubah verifikasi menjadi "Sudah" hanya setelah dicek di Maps. Jika mengisi tautan Maps, tautan itu yang dipakai lebih dulu.
- **Foto:** pada formulir, pilih Foto usaha (kamera atau galeri), Simpan. Foto baru menggantikan yang lama.
- **Publikasi:** Draft = belum tampil, Published = tampil, Hidden = disembunyikan sementara.
- **Hapus:** permanen. Jika ragu, pilih Hidden.

## C. Serah terima dan perawatan
- **Admin baru:** ulangi langkah A4 dan A5.
- **Admin berhenti:** hapus akunnya di Authentication > Users.
- **Lupa kata sandi:** hapus akun itu, lalu buat lagi (A4 dan A5). Data UMKM tidak hilang.
- Serahkan akses email, Supabase, dan hosting ke minimal dua perangkat Kalurahan. Jangan tulis kata sandi di file website.
- Paket gratis Supabase dapat dijeda bila lama tidak diakses. Cek dasbor tiap bulan dan aktifkan lagi bila dijeda.
- Cadangkan data tiap bulan: Table Editor > umkm > ekspor CSV.

## Privasi
Publikasikan hanya dengan izin pemilik usaha. Siapa pun yang punya tautan foto bisa membukanya, termasuk foto usaha berstatus Draft/Hidden.
