/* Uji parser impor CV (tanpa library, jalankan: node tests/cvimport.test.js) */
const assert = require('assert');
const P = require('../assets/js/cvimport.js');
let n = 0;
function t(name, fn) { fn(); n++; console.log('ok  ' + name); }

const own = `BUDI SANTOSO
081234567890 | budi.santoso@email.com | linkedin.com/in/budi-santoso
Bekasi Timur, Kota Bekasi, Jawa Barat 17112
Lulusan S1 Informatika dengan pengalaman di bidang IT Support dan teknisi komputer, terbiasa bekerja mandiri.
PENDIDIKAN
Universitas Contoh Nusantara\tBekasi
S1, Teknik Informatika | IPK: 3.50/4.00\tAgustus 2018 - Juli 2022
PENGALAMAN KERJA
PT Teknologi Maju Bersama\tJakarta
IT Support\tJanuari 2023 - Sekarang
• Melakukan instalasi dan konfigurasi komputer
• Menyusun dokumentasi teknis dan SOP
RIWAYAT MAGANG
Dinas Komunikasi dan Informatika\tBekasi
IT Support (Magang)\tMaret 2022 - Mei 2022
SKILL
Soft Skill\tKomunikasi efektif, Kerja sama tim
SERTIFIKASI
Network and Infrastructure, BNSP, Nomor: 61929 0000, Juni 2025`.split('\n');

t('data pribadi dan kontak', () => {
  const p = P.parse(own).personal;
  assert.deepStrictEqual([p.first, p.last, p.email, p.phone, p.linkedin], ['Budi', 'Santoso', 'budi.santoso@email.com', '081234567890', 'linkedin.com/in/budi-santoso']);
  assert.ok(/^Bekasi Timur/.test(p.addr));
});
t('pendidikan', () => {
  const e = P.parse(own).edu[0];
  assert.deepStrictEqual([e.school, e.degree, e.field, e.gpa, e.loc, e.start, e.end], ['Universitas Contoh Nusantara', 'S1', 'Teknik Informatika', '3.50/4.00', 'Bekasi', 'Agustus 2018', 'Juli 2022']);
});
t('pengalaman kerja dan magang', () => {
  const r = P.parse(own);
  assert.strictEqual(r.work.length, 1); assert.strictEqual(r.intern.length, 1);
  assert.deepStrictEqual([r.work[0].company, r.work[0].role, r.work[0].end], ['PT Teknologi Maju Bersama', 'IT Support', 'Sekarang']);
  assert.strictEqual(r.work[0].bullets.split('\n').length, 2);
  assert.strictEqual(r.intern[0].role, 'IT Support (Magang)');
});
t('skill dan sertifikasi', () => {
  const r = P.parse(own);
  assert.deepStrictEqual(r.skills[0], { cat: 'Soft Skill', list: 'Komunikasi efektif, Kerja sama tim' });
  assert.deepStrictEqual(r.certs[0], { name: 'Network and Infrastructure', issuer: 'BNSP', number: '61929 0000', date: 'Juni 2025' });
});
t('format Inggris, satu baris per entri', () => {
  const r = P.parse(`John Michael Doe
Jakarta, Indonesia | +62 811 2233 4455 | john.doe@mail.com
Work Experience
Senior Backend Engineer, Tokopedia, Jakarta   Jan 2022 – Present
• Led migration of monolith to microservices
Education
Bachelor of Science in Computer Science, Institut Teknologi Bandung, 2015 - 2019, GPA 3.8/4.0`.split('\n'));
  assert.deepStrictEqual([r.work[0].role, r.work[0].company, r.work[0].start, r.work[0].end], ['Senior Backend Engineer', 'Tokopedia', 'Januari 2022', 'Sekarang']);
  assert.deepStrictEqual([r.edu[0].degree, r.edu[0].field, r.edu[0].gpa], ['S1', 'Computer Science', '3.8/4.0']);
});
t('data pribadi gaya Indonesia (TTL, jenis kelamin)', () => {
  const p = P.parse(`SITI NURHALIZA
DATA PRIBADI
Tempat, Tanggal Lahir : Bogor, 17 Agustus 1999
Jenis Kelamin : Perempuan
Status : Belum Menikah`.split('\n')).personal;
  assert.deepStrictEqual([p.tempat, p.tgl, p.jk, p.status], ['Bogor', '1999-08-17', 'Perempuan', 'Belum Menikah']);
});
t('file kosong tidak error', () => { assert.ok(P.parse([]).warnings.length); });
console.log(n + ' uji lulus');
