# Lamarin V2: panduan setup

Dokumen ini mencakup fase 2 sampai 4 (database, autentikasi, cloud storage). Fase lain (Master Profile, Job Tracker, dst.) belum dikerjakan.

## 1. Arsitektur

- Frontend statis (HTML/CSS/JS), tanpa server sendiri.
- Supabase Auth untuk akun, Supabase PostgreSQL untuk data, Row Level Security (RLS) untuk isolasi data antar pengguna.
- `assets/vendor/supabase.js` adalah supabase-js yang disalin lokal (tanpa CDN).
- Tanpa `config.js` terisi, aplikasi berjalan **mode lokal** seperti versi lama (tanpa akun).

### Batasan yang perlu Anda tahu
- Sesi disimpan supabase-js di `localStorage`, **bukan cookie HttpOnly**. Cookie HttpOnly, CSRF token, dan rate limiting buatan sendiri hanya mungkin dengan server. Pada arsitektur statis, pertahanan utamanya adalah RLS, validasi di database, dan rate limit bawaan Supabase Auth. Karena sesi ada di `localStorage`, celah XSS di aplikasi akan berbahaya. Karena itu semua teks pengguna di dashboard di-escape (`LM.esc`) dan Anda sebaiknya menambah header CSP di hosting (lihat bagian 6).
- Penjagaan halaman di frontend hanya untuk pengalaman pengguna. Data tetap terlindungi karena RLS menolak akses tanpa login atau milik orang lain.
- Percobaan login gagal dibatasi di browser (5 kali lalu jeda) hanya sebagai lapisan UX. Batas sebenarnya diatur di Supabase (lihat bagian 5).

## 2. Buat proyek Supabase
1. Daftar di https://supabase.com lalu buat project baru (paket gratis cukup).
2. Buka **SQL Editor**, tempel seluruh isi `supabase/migrations/001_schema.sql`, klik **Run**. Aman dijalankan ulang.
3. Buka **Project Settings > API**. Salin **Project URL** dan **anon public key**.

## 3. Isi konfigurasi
Edit `assets/js/config.js`:
```js
window.LAMARIN_CONFIG = { supabaseUrl: 'https://xxxx.supabase.co', supabaseAnonKey: 'eyJ...anon...' };
```
Anon key memang publik. **Jangan pernah** memasukkan `service_role` key atau password database ke file mana pun di folder ini.

## 4. Atur Authentication di Supabase
**Authentication > URL Configuration**
- *Site URL*: alamat situs Anda yang sebenarnya, mis. `https://lamarin.example.com/`
- *Redirect URLs*: tambahkan alamat yang sama, dan `http://localhost:8080/` untuk uji lokal.

**Authentication > Providers > Email**
- Aktifkan *Confirm email* (verifikasi email wajib).
- *Minimum password length*: 8 atau lebih.

**Penting:** tautan di email verifikasi dan reset password tidak bisa mengarah ke `file://`. Jalankan lewat server HTTP:
```
cd surat-lamaran
npx serve -l 8080        # atau: python3 -m http.server 8080
```
lalu buka http://localhost:8080/ . Login dengan email dan password sendiri tetap bisa dari `file://`, tetapi verifikasi email dan reset password butuh alamat http(s). Tautan verifikasi paling mulus dibuka di browser yang sama dengan tempat Anda mendaftar (alur PKCE). Bila dibuka di perangkat lain, email tetap terverifikasi, tinggal login.

## 5. Rate limiting dan keamanan tambahan (di dashboard Supabase)
- **Authentication > Rate Limits**: atur batas login, kirim email, dan reset password.
- **Authentication > Attack Protection**: aktifkan CAPTCHA (hCaptcha/Turnstile) bila situs publik.
- SMTP bawaan Supabase hanya untuk uji coba dan sangat terbatas. Untuk produksi pasang SMTP sendiri (Resend, SendGrid, dsb.).

## 6. Deploy
Situs statis ini bisa di-host di Netlify, Vercel, Cloudflare Pages, atau GitHub Pages: unggah isi folder `surat-lamaran`. Tambahkan header (contoh Netlify `_headers`):
```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' https://*.supabase.co
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
```
Sesuaikan bila Anda mengubah sumber font. `unsafe-inline` dibutuhkan karena editor memakai skrip dan gaya inline.

## 7. Skema database (ringkas)
| Tabel | Isi |
|---|---|
| `profiles` | nama, headline, telepon (1 baris per user, dibuat otomatis saat daftar) |
| `master_profiles` | data utama pengguna (disiapkan, UI fase 5) |
| `cv_documents`, `cover_letters` | dokumen; `data` berisi seluruh isi editor; `client_id` = id lokal agar migrasi tidak dobel |
| `folders` | folder dokumen (disiapkan) |
| `job_applications`, `application_notes` | pelacak lamaran (disiapkan, UI fase 6) |
| `certificates` | sertifikat (disiapkan) |
| `document_versions` | riwayat versi otomatis, maksimal 30 per dokumen (diisi trigger) |
| `audit_log` | catatan keamanan: login, logout, ganti password, migrasi. Hanya bisa ditambah dan dibaca pemiliknya |

Semua tabel memakai RLS yang dipaksa (`FORCE ROW LEVEL SECURITY`). Hak akses tabel dicabut dari `anon`, dan `authenticated` hanya diberi yang perlu (least privilege). Lampiran lintas tabel (mis. CV pada lamaran) dijaga foreign key gabungan `(id, user_id)` sehingga tidak bisa menunjuk data milik orang lain.

Catatan: fungsi trigger (`snapshot_version`, `handle_new_user`) dan `delete_my_account()` berjalan sebagai `security definer` dengan pemilik `postgres` di Supabase, yang melewati RLS. Itu disengaja dan dibatasi dengan `search_path` tetap serta pengecekan `auth.uid()`.

## 8. Cara kerja cloud storage dan migrasi
- Dokumen tetap disimpan di `localStorage` sebagai cache, lalu disinkronkan ke cloud otomatis (jeda 1,5 detik setelah perubahan).
- Saat pertama login, jika ada dokumen lokal yang belum ada di akun, muncul dialog persetujuan. Jika setuju, dokumen diunggah lalu **diverifikasi** (dibaca ulang dari server dan dibandingkan isinya). Salinan lokal **tidak** dihapus oleh migrasi. Jika verifikasi gagal, tidak ada yang berubah dan Anda diberi tahu.
- Saat keluar: bila semua sudah tersinkron, cache di browser dibersihkan (aman untuk komputer bersama). Bila ada yang belum tersinkron, Anda diperingatkan dan salinannya disimpan khusus untuk akun itu.
- Konflik antar perangkat: versi yang lebih baru menang. Isi lama yang tertimpa di cloud tetap ada di `document_versions`.
- **Hapus akun** (Settings > Hapus akun): memanggil `delete_my_account()` yang menghapus pengguna dan seluruh datanya lewat `ON DELETE CASCADE`.

## 9. Pengujian
Lihat `docs/TESTING.md` untuk apa yang sudah dan belum diuji.
