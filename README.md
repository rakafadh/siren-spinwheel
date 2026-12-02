# SIREN Spin

Roda putar sederhana bertema SIREN. Situs statis (HTML, CSS, JavaScript) tanpa build, jadi bisa langsung dibuka atau dipasang di GitHub Pages.

## Fitur

- **Spin:** roda beranimasi halus dengan bunyi klik, hasil di pop-up, dan riwayat hasil.
- **Mode tampilan:** layar penuh tanpa menu dan tanpa akses ke Pengaturan, untuk ditayangkan ke layar besar. Keluar dengan Esc atau tombol Keluar yang muncul saat mouse digerakkan. Pintasan: tombol F.
- **Pengaturan:**
  - isi dan ubah pilihan (bisa tempel banyak baris sekaligus);
  - judul roda;
  - opsi hapus pilihan setelah terpilih (bisa dikembalikan);
  - peluang tiap pilihan: **Normal**, **Langka** (10× lebih jarang, tetap bisa keluar), atau **Tidak pernah** (tampil di roda tapi selalu dilewati), lengkap dengan persentase peluangnya.
- **Penyimpanan:** pilihan dan aturan tersimpan di browser (localStorage). Riwayat spin hanya berlaku untuk satu sesi: tetap ada saat halaman dimuat ulang, dan hilang saat tab atau browser ditutup.

## Menjalankan

Buka `index.html` di browser, atau jalankan server lokal:

```
python3 -m http.server 8080
```

lalu buka http://localhost:8080.

## GitHub Pages

Settings → Pages → Deploy from a branch → `main` / root.

Font Plus Jakarta Sans dan Geist Mono memakai lisensi SIL Open Font License 1.1 (lihat `assets/FONTS-LICENSE.txt`).
