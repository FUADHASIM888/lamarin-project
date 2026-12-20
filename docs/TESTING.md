# Status pengujian

## Sudah diuji
**RLS dan skema (Postgres lokal via PGlite, 24 uji, semua lulus)**
`supabase/tests/rls.test.mjs`. Dijalankan dengan dua pengguna: User B tidak bisa membaca/mengubah/menghapus data User A; tidak bisa menyisipkan baris atas nama A; tidak bisa melampirkan CV milik A ke lamarannya; status dan URL tidak valid ditolak; versi dokumen tercatat; `audit_log` tidak bisa diubah atau dihapus; `anon` ditolak; migrasi bisa dijalankan dua kali; `delete_my_account()` menghapus semua data pemiliknya dan tidak menyentuh pengguna lain.
Cara menjalankan: `cd supabase/tests && npm i @electric-sql/pglite && node rls.test.mjs`

**Alur aplikasi (browser Chrome, 29 uji, semua lulus)**
Dijalankan terhadap **server Supabase tiruan** (stub di memori), bukan Supabase asli. Mencakup: penjagaan halaman, validasi form, daftar dan layar verifikasi, kirim ulang verifikasi, login sebelum verifikasi ditolak, pembatasan percobaan login, migrasi dengan persetujuan dan verifikasi, salinan lokal tetap utuh, sinkron dokumen baru, hapus dokumen, sesi tetap setelah reload, edit profil, ganti password, logout membersihkan cache, isolasi dua akun di satu browser, hapus akun dengan konfirmasi, lupa password.

**Perbaikan UI**: running text tetap bergerak saat hover (diukur: posisi berubah, `animation-play-state: running`); tema tersimpan setelah refresh.

## BELUM diuji (jujur)
- Terhadap **proyek Supabase asli**: pengiriman email verifikasi/reset, tautan PKCE, rate limit server, dan RLS lewat PostgREST. Stub dan PGlite meniru perilaku, bukan pengganti uji pada proyek Anda. Langkah uji manual: daftar dengan dua email berbeda, buat dokumen di masing-masing, pastikan tidak saling terlihat di tab Table Editor > cv_documents dengan filter akun.
- Firefox, Safari, Edge.
- Dua perangkat sekaligus (konflik sinkron).
- Fase 5 sampai 9 (Master Profile, Job Tracker, ATS checker, versi dan folder di UI, dst.) belum dikerjakan.

## Impor CV (Desember 2026)
**Sudah diuji**: parser dengan 7 uji unit (`node tests/cvimport.test.js`); impor bolak-balik dari PDF teks hasil cetak ke-22 template CV Lamarin (990 dari 990 kolom cocok dengan data asli); DOCX buatan python-docx (paragraf dan tata letak tabel); alur UI di Chrome dari file:// (PDF, DOCX, mode ganti dan gabung, pesan untuk PDF gambar dan .doc).
**BELUM diuji (jujur)**: CV nyata buatan orang lain dalam jumlah besar. Parser memakai aturan kata kunci, jadi layout yang tidak lazim bisa salah kolom; karena itu hasilnya selalu ditinjau dulu sebelum dipindahkan. OCR untuk PDF scan belum ada. Firefox, Safari, Edge belum dicoba.
