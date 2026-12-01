# SIREN Spin

Roda putar sederhana bertema SIREN. Situs statis (HTML, CSS, JavaScript) tanpa build, jadi bisa langsung dibuka atau dipasang di GitHub Pages.

## Fitur

- **Spin:** roda beranimasi halus dengan bunyi klik, hasil di pop-up, dan riwayat hasil.
- **Pengaturan:**
  - isi dan ubah pilihan (bisa tempel banyak baris sekaligus);
  - judul roda;
  - opsi hapus pilihan setelah terpilih (bisa dikembalikan);
  - tanda **Tidak pernah terpilih** untuk pilihan yang tetap tampil di roda tapi selalu dilewati.
- **Penyimpanan:** data tersimpan di browser (localStorage), jadi tetap ada setelah halaman dimuat ulang.

## Menjalankan

Buka `index.html` di browser, atau jalankan server lokal:

```
python3 -m http.server 8080
```

lalu buka http://localhost:8080.

## GitHub Pages

Settings → Pages → Deploy from a branch → `main` / root.

Font Plus Jakarta Sans dan Geist Mono memakai lisensi SIL Open Font License 1.1 (lihat `assets/FONTS-LICENSE.txt`).
