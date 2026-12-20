/* Lamarin - impor CV lama.
   Membaca file CV (PDF teks, DOCX, TXT), mengenali bagian-bagiannya, dan mengubahnya menjadi
   data CV Lamarin (bentuk yang sama dengan S.cv di editor). Semua berjalan di browser;
   file tidak diunggah ke mana pun.

   Dua lapis:
   1) pembaca file -> daftar baris teks   (LMCVImport.readFile)
   2) parser baris -> data CV             (LMCVImport.parse)
   Parser tidak butuh DOM sehingga bisa diuji di Node (lihat tests/cvimport.test.js). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LMCVImport = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';

/* ============================== util umum ============================== */
var MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var MID = { jan: 0, feb: 1, mar: 2, apr: 3, mei: 4, may: 4, jun: 5, jul: 6, agu: 7, aug: 7, sep: 8, okt: 9, oct: 9, nov: 10, des: 11, dec: 11 };

var MON = '(?:jan(?:uari|uary)?|feb(?:ruari|ruary)?|mar(?:et|ch)?|apr(?:il)?|mei|may|jun[ei]?|jul[iy]?|agu(?:stus)?|aug(?:ust)?|sep(?:t(?:ember)?)?|okt(?:ober)?|oct(?:ober)?|nov(?:ember)?|des(?:ember)?|dec(?:ember)?)';
var YR = '(?:19|20)\\d{2}';
var DT = '(?:' + MON + '\\.?,?\\s*' + YR + '|(?:0?[1-9]|1[0-2])\\s*[\\/.-]\\s*' + YR + '|' + YR + ')';
var NOW = '(?:sekarang|saat\\s+ini|sampai\\s+(?:dengan\\s+)?(?:sekarang|saat\\s+ini)|hingga\\s+(?:saat\\s+)?(?:ini|sekarang)|present|current|now|kini|masih\\s+(?:aktif|bekerja)|ongoing|to\\s+date)';
var SEP = '(?:-|\u2013|\u2014|to|until|till|sampai(?:\\s+dengan)?|s\\/d|s\\.d\\.?|sd|hingga|~)';
var RANGE = new RegExp('\\b(' + DT + ')\\s*' + SEP + '\\s*(' + DT + '|' + NOW + ')(?!\\d)', 'i');
var MONYEAR = new RegExp('\\b(' + MON + '\\.?,?\\s*' + YR + ')\\b', 'i');
var NOWRE = new RegExp('^' + NOW + '$', 'i');

var BUL_SYM = '\\u2022\\u25CF\\u25AA\\u25E6\\u2023\\u2043\\u2219\\u00B7\\u25A0\\u25CB\\u25BA\\u27A2\\u2713\\u2714\\u2023\\u25B6\\u2192';
var BUL = new RegExp('^\\s*(?:[' + BUL_SYM + ']\\s*|[-\\u2013\\u2014*]\\s+)');

function trim(s) { return String(s == null ? '' : s).replace(/^\s+|\s+$/g, ''); }
function collapse(s) { return trim(String(s).replace(/[ \u00A0]+/g, ' ')); }
function isBullet(t) { return BUL.test(t); }
function unbullet(t) { return trim(t.replace(BUL, '')); }
function words(s) { return trim(s).split(/\s+/).filter(Boolean); }
function titleCase(s) {
  return s.toLowerCase().replace(/(^|[\s\-'])([a-z\u00E0-\u00FF])/g, function (m, a, b) { return a + b.toUpperCase(); });
}
function isUpper(s) { return /[A-Z]/.test(s) && s === s.toUpperCase(); }

/* membersihkan satu baris mentah dari artefak PDF/Word (ikon, spasi ganjil), tab dipertahankan */
function cleanLine(raw) {
  var t = String(raw == null ? '' : raw);
  t = t.replace(/[\uF0B7\uF0A7\uF076\uF0D8\uF0FC\uF02D\uF06E\uF0A8]/g, '\u2022');
  t = t.replace(/[\uE000-\uF8FF\u200B-\u200F\uFEFF\u00AD\u2060]/g, '');
  t = t.replace(/^\s*[\u27A2\u2713\u2714\u25BA\u25AA\u25CF\u25CB\u25A0\u2043\u2023\u25E6\u2219]\s*/, '\u2022 ');
  t = t.replace(/[\u2600-\u27BF\uFE0F]|[\uD83C-\uD83E][\uDC00-\uDFFF]/g, '');
  t = t.replace(/\u00A0/g, ' ');
  t = t.split('\t').map(function (p) { return collapse(p); }).join('\t');
  t = t.replace(/^\t+|\t+$/g, '').replace(/\t{2,}/g, '\t');
  return trim(t);
}

/* ============================== tanggal ============================== */
function normDate(s) {
  s = collapse(s);
  if (NOWRE.test(s)) return 'Sekarang';
  var m = s.match(/^([a-z]+)\.?,?\s*((?:19|20)\d{2})$/i);
  if (m) { var k = m[1].slice(0, 3).toLowerCase(); if (MID[k] != null) return MONTHS[MID[k]] + ' ' + m[2]; }
  m = s.match(/^(0?[1-9]|1[0-2])\s*[\/.-]\s*((?:19|20)\d{2})$/);
  if (m) return MONTHS[+m[1] - 1] + ' ' + m[2];
  return s;
}
function tidyRest(s) {
  s = s.replace(/\(\s*\)|\[\s*\]/g, ' ').replace(/[ ]+/g, ' ');
  s = s.split('\t').map(function (p) {
    p = trim(p).replace(/^[\s,;:|\u2013\u2014\-\u2022\u00B7]+|[\s,;:|\u2013\u2014\-\u2022\u00B7]+$/g, '');
    var o = (p.match(/\(/g) || []).length, c = (p.match(/\)/g) || []).length;
    if (c > o) p = trim(p.replace(/[\s)]+$/, '')); if (o > c) p = trim(p.replace(/^[\s(]+/, ''));
    return p;
  }).filter(Boolean).join('\t');
  return trim(s);
}
function cut(line, m) { return line.slice(0, m.index) + '\t' + line.slice(m.index + m[0].length); }
/* single: izinkan tahun tunggal ("Lulus 2022") */
function extractDates(line, single) {
  var m = RANGE.exec(line);
  if (m) return { found: true, start: normDate(m[1]), end: normDate(m[2]), rest: tidyRest(cut(line, m)) };
  m = MONYEAR.exec(line);
  if (m) return { found: true, start: single === 'end' ? '' : normDate(m[1]), end: single === 'end' ? normDate(m[1]) : '', rest: tidyRest(cut(line, m)) };
  if (single) {
    m = /(?:^|[\s(,\-\u2013])((?:19|20)\d{2})(?=\s*\)?\s*$|\s*\))/.exec(line);
    if (m) {
      var idx = m.index + m[0].indexOf(m[1]);
      return { found: true, start: '', end: m[1], rest: tidyRest(line.slice(0, idx) + '\t' + line.slice(idx + 4)) };
    }
  }
  return { found: false, start: '', end: '', rest: line };
}
function hasDate(line, single) {
  if (RANGE.test(line) || MONYEAR.test(line)) return true;
  return !!single && line.length < 100 && /(?:^|[\s(,\-\u2013])(?:19|20)\d{2}(?=\s*\)?\s*$|\s*\))/.test(line);
}
function toISO(s) {
  s = collapse(s);
  var m = s.match(/(\d{1,2})[\s\-\/.]+([A-Za-z]+|\d{1,2})[\s\-\/.,]+((?:19|20)\d{2})/);
  if (m) {
    var mo = /^\d+$/.test(m[2]) ? +m[2] : (MID[m[2].slice(0, 3).toLowerCase()] != null ? MID[m[2].slice(0, 3).toLowerCase()] + 1 : 0);
    if (mo >= 1 && mo <= 12 && +m[1] >= 1 && +m[1] <= 31) return m[3] + '-' + (mo < 10 ? '0' : '') + mo + '-' + (+m[1] < 10 ? '0' : '') + (+m[1]);
  }
  m = s.match(/((?:19|20)\d{2})-(\d{2})-(\d{2})/);
  return m ? m[0] : '';
}

/* ============================== pola kata kunci ============================== */
var ROLE = /\b(manager|manajer|staff|staf|engineer|developer|programmer|admin|administrator|supervisor|officer|assistant|asisten|support|teknisi|technician|analyst|analis|kepala|ketua|koordinator|coordinator|director|direktur|designer|desainer|consultant|konsultan|specialist|spesialis|executive|eksekutif|intern|magang|trainee|operator|sekretaris|secretary|akuntan|accountant|marketing|sales|kasir|cashier|guru|dosen|lecturer|teacher|leader|lead|head|wakil|anggota|member|freelancer?|penulis|writer|editor|architect|arsitek|surveyor|inspector|helper|driver|pengemudi|perawat|nurse|dokter|apoteker|pharmacist|bendahara|treasurer|volunteer|relawan|owner|founder|fullstack|full-stack|frontend|backend|tester|devops|instruktur|instructor|mentor|pengawas|petugas|pelaksana|pegawai|karyawan|tenaga|advisor|penasihat|representative|agent|agen|recruiter|researcher|peneliti|asisten)\b/i;
var COMP = /\b(pt|cv|ud|pd|tbk|inc|ltd|llc|corp|corporation|co|company|perusahaan|bank|rs|rsu|rsud|dinas|kementerian|universitas|university|institut|sekolah|school|toko|yayasan|foundation|group|grup|studio|agency|agensi|klinik|hotel|restoran|restaurant|koperasi|badan|kantor|pemerintah|laboratorium|lab|puskesmas|startup|technologies|teknologi|solusi|solutions|indonesia|nusantara|himpunan|ukm|bem|osis|komunitas|community|club|klub|organisasi|organization|labs|digital|mandiri|persada|sejahtera|jaya|abadi|utama|sentosa|bersama)\b/i;
var COMP_STRONG = /\b(pt|cv|ud|pd|tbk|inc|ltd|llc|corp|corporation|co|company|perusahaan|bank|rs|rsu|rsud|dinas|kementerian|universitas|university|institut|sekolah|school|toko|yayasan|foundation|studio|agency|agensi|klinik|hotel|restoran|restaurant|koperasi|badan|kantor|puskesmas|himpunan|ukm|bem|osis|komunitas|community|club|klub|organisasi|organization|group|grup)\b/i;
var SCHOOL = /\b(universitas|university|institut|institute|politeknik|polytechnic|sekolah|school|akademi|academy|college|stmik|stikes|stie|smk|sma|smp|madrasah|univ\.?|poltek)\b/i;
var DEGREE = /\b(S-?[1-3]|D-?[1-4]|Diploma(?:\s*[1-4])?|Sarjana|Magister|Doktor|Bachelor(?:'s)?|Master(?:'s)?|Ph\.?D|SMA|SMK|SMP|MAN|MA|High\s+School|Associate)\b/i;
var ADDR = /\b(jl\.?|jalan|gg\.?|gang|rt\.?\s*\d|rt\/rw|rw\.?\s*\d|no\.?\s*\d|kel\.?|kelurahan|desa|kec\.?|kecamatan|kota|kab\.?|kabupaten|provinsi|prov\.?|jakarta|bekasi|bandung|surabaya|yogyakarta|semarang|medan|tangerang|depok|bogor|malang|solo|jawa|sumatera|kalimantan|sulawesi|bali|banten|indonesia|street|road|ave(?:nue)?)\b|\b\d{5}\b/i;
var ADDR_STRONG = /\b(jl\.?|jalan|gg\.?|rt\.?\s*\d|rw\.?\s*\d|rt\/rw|kel\.|kelurahan|kec\.|kecamatan|kab\.|kabupaten|no\.\s*\d)|\b\d{5}\b/i;
var TITLEWORDS = /^(curriculum\s+vitae|cv|resume|riwayat\s+hidup|daftar\s+riwayat\s+hidup|biodata|data\s+diri|lamaran)$/i;

/* ============================== heading bagian ============================== */
var HEADS = [
  ['personal', /^(data|informasi|detail|identitas)\s+(pribadi|diri|personal)$|^personal\s+(data|details?|information|info)$|^biodata$|^identitas(\s+diri)?$/],
  ['contact', /^(informasi\s+)?(kontak|contacts?)(\s+saya)?$|^hubungi\s+saya$|^contact\s+(info|information|details?)$/],
  ['intern', /^(riwayat\s+|pengalaman\s+|kegiatan\s+)?(magang|internships?|praktik\s+kerja\s+lapangan|pkl)(\s+experience)?$|^on\s+the\s+job\s+training$/],
  ['org', /^(pengalaman\s+|riwayat\s+|kegiatan\s+)?(organisasi|organi[sz]ations?|kepanitiaan|volunteer(ing)?|relawan|ekstrakurikuler|extracurricular(\s+activities)?|kegiatan\s+sosial|leadership(\s+experience)?)(\s+dan\s+(kepanitiaan|volunteer|kegiatan\s+sosial|kepemimpinan))?$|^organi[sz]ational\s+experience$|^aktivitas(\s+organisasi)?$/],
  ['certs', /^(sertifikasi|sertifikat|certifications?|certificates?|licen[sc]es?|lisensi|pelatihan|training|kursus|courses?)(\s+dan\s+(sertifikasi|sertifikat|pelatihan|kursus|seminar|workshop|training|lisensi|penghargaan))?$|^(pelatihan|training|kursus)\s+dan\s+(sertifikasi|sertifikat)$|^licen[sc]es?\s+dan\s+certifications?$/],
  ['edu', /^(riwayat\s+|latar\s+belakang\s+|jenjang\s+)?(pendidikan|education)(\s+(formal|terakhir|dan\s+pelatihan|dan\s+kursus))?$|^academic(\s+background)?$|^education\s+dan\s+training$/],
  ['work', /^(pengalaman(\s+(kerja|pekerjaan|profesional|profesi|karir|karier|bekerja))?(\s+dan\s+(organisasi|magang))?|riwayat\s+(kerja|pekerjaan|karir|karier|profesional)|(work|professional|employment|career)\s+(experience|history)|experience|employment|work\s+history|pengalaman\s+kerja\s+dan\s+\w+)$/],
  ['skills', /^(skills?|keahlian|kemampuan|keterampilan|kompetensi|competenc(y|ies)|expertise|core\s+(skills|competencies)|key\s+skills|kemampuan\s+(teknis|dasar)|keahlian\s+(teknis|utama)|(hard|soft|technical)\s+skills?|skills?\s+dan\s+\w+|keahlian\s+dan\s+kemampuan|kemampuan\s+dan\s+keahlian|skill\s+dan\s+keahlian|teknologi|tools|tech\s+stack)$/],
  ['summary', /^(profil|profile|ringkasan|summary|objectives?|objektif|tentang\s+saya|about(\s+me)?|tujuan(\s+karir|\s+karier)?|career\s+objectives?|personal\s+(statement|profile)|professional\s+(summary|profile)|ringkasan\s+(profesional|pribadi|singkat)|profil\s+(singkat|pribadi|profesional|saya)|executive\s+summary|deskripsi\s+diri|summary\s+of\s+qualifications)$/],
  ['custom', /^(proyek|projects?|penghargaan|awards?|prestasi|achievements?|honors?|bahasa|languages?|kemampuan\s+bahasa|referensi|references?|hobi|hobbies|hobby|minat|interests?|publikasi|publications?|portofolio|portfolio|seminar(\s+dan\s+\w+)?|workshop|informasi\s+tambahan|additional\s+information|lain\s?lain|lainnya|others?|aktivitas\s+lain|pengalaman\s+lain|proyek\s+dan\s+\w+|penghargaan\s+dan\s+\w+|prestasi\s+dan\s+\w+)$/]
];
HEADS.forEach(function (h) { h[1] = new RegExp(h[1].source, 'i'); });

var CONN = /^(dan|and|&|of|serta|di|in|for|the|atau|\/)$/i;
function normH(s) {
  return s.toLowerCase().replace(/&/g, ' dan ').replace(/[^a-z0-9\u00C0-\u024F\s]/g, ' ').replace(/\s+/g, ' ').trim();
}
function headKey(t) {
  if (!t || t.indexOf('\t') >= 0 || isBullet(t)) return null;
  var s = trim(t.replace(/^[\s\-\u2013\u2014_=*#|:>\u2022\u00B7]+|[\s\-\u2013\u2014_=*#|:<\u2022\u00B7]+$/g, ''));
  if (!s || s.length > 48) return null;
  var ws = s.split(/\s+/);
  if (ws.length > 6 || /\d/.test(s) || /[.!?;,]$/.test(s)) return null;
  var up = isUpper(s), ti = ws.every(function (w) { return /^[A-Z\u00C0-\u00DE&]/.test(w) || CONN.test(w); }), co = /:\s*$/.test(t);
  if (!(up || ti || co)) return null;
  var n = normH(s);
  for (var i = 0; i < HEADS.length; i++) if (HEADS[i][1].test(n)) return { key: HEADS[i][0], title: s, n: n };
  return null;
}

/* ============================== kontak ============================== */
var RE_EMAIL = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(?:\.[A-Za-z0-9\-]+)+/;
var RE_LI = /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/[^\s|,;]+/i;
var RE_WEB = /(?:https?:\/\/)?(?:www\.)?[a-z0-9][a-z0-9\-]*(?:\.[a-z0-9\-]+)*\.(?:com|id|co\.id|net|org|io|dev|me|app|site|web\.id|ac\.id|my\.id|xyz)(?:\/[^\s|,;]*)?/i;
var LABEL = /^(?:e-?mail|email|surel|telp?|telepon|phone|hp|ph|no\.?\s*(?:hp|telp|telepon|wa)|mobile|wa|whatsapp|linkedin|website|web|situs|alamat|address|domisili)\.?(?:\s*[:\-]\s*|\s+)/i;
function stripProto(u) { return u.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, ''); }
function joinAddr(a, b) { a = trim(a); return a ? a + (/[,;]$/.test(a) ? ' ' : ', ') + b : b; }
function digitsOf(s) { return (s.match(/\d/g) || []).length; }

function scanContact(lines, acc, left) {
  lines.forEach(function (ln) {
    ln.split(/\t|\s[|\u2022\u00B7]\s|\s{3,}|;\s*/).forEach(function (seg0) {
      var seg = trim(seg0); if (!seg) return;
      var lab = (seg.match(LABEL) || [''])[0], isAddrLab = /^(alamat|address|domisili)/i.test(lab);
      seg = trim(seg.replace(LABEL, ''));
      if (!seg) return;
      if (isAddrLab) { acc.addr = joinAddr(acc.addr, seg); return; }
      var m;
      if ((m = RE_EMAIL.exec(seg))) { if (!acc.email) acc.email = m[0]; seg = trim(seg.replace(m[0], ' ').replace(LABEL, '')); if (!seg) return; }
      if ((m = RE_LI.exec(seg))) { if (!acc.linkedin) acc.linkedin = stripProto(m[0]); seg = trim(seg.replace(m[0], ' ')); if (!seg) return; }
      if (seg.length <= 44) {
        var pm = /(?:\+\s?)?\(?\d[\d\s().\-]{7,}\d/.exec(seg);
        if (pm && digitsOf(pm[0]) >= 9 && digitsOf(pm[0]) <= 15) {
          if (!acc.phone) acc.phone = trim(pm[0]);
          seg = trim(seg.replace(pm[0], ' ').replace(LABEL, '').replace(/^(?:e-?mail|hp|telp?\.?|phone|wa)\s*:?\s*$/i, ''));
          if (!seg) return;
        }
      }
      if (!/\s/.test(seg) || /^(?:https?:\/\/|www\.)/i.test(seg)) {
        if ((m = RE_WEB.exec(seg)) && m[0].length >= seg.length - 2 && !/@/.test(seg)) { if (!acc.web) acc.web = stripProto(m[0]); return; }
      }
      left.push(seg);
    });
  });
}

/* ============================== data pribadi ============================== */
var KV = [
  ['ttl', /^(tempat\s*[,\/]?\s*(tanggal|tgl\.?)\s*lahir|ttl|tempat\s*lahir|place\s+of\s+birth|born|tanggal\s+lahir|tgl\.?\s*lahir|date\s+of\s+birth|dob|lahir)$/i],
  ['jk', /^(jenis\s+kelamin|gender|sex|kelamin)$/i],
  ['status', /^(status(\s+(pernikahan|perkawinan|nikah|marital|sipil))?|marital\s+status)$/i],
  ['addr', /^(alamat(\s+(lengkap|domisili|rumah|saat\s+ini))?|address|domisili)$/i],
  ['email', /^(e-?mail|email|surel)$/i],
  ['phone', /^(telp?\.?|telepon|phone|hp|no\.?\s*(hp|telp|telepon|wa)|mobile|wa|whatsapp|handphone)$/i],
  ['linkedin', /^linkedin$/i],
  ['web', /^(website|web|situs|portfolio|portofolio)$/i],
  ['skip', /^(agama|religion|kewarganegaraan|nationality|warga\s+negara|tinggi(\s+badan)?|berat(\s+badan)?|height|weight|golongan\s+darah|hobi|hobby|nama(\s+lengkap)?|name)$/i]
];
function kvKey(label) { label = trim(label.replace(/[:\s]+$/, '')); for (var i = 0; i < KV.length; i++) if (KV[i][1].test(label)) return KV[i][0]; return null; }
function mapJK(v) { if (/perempuan|wanita|female|^p$|^w$/i.test(v)) return 'Perempuan'; if (/laki|pria|male|^l$/i.test(v)) return 'Laki-laki'; return ''; }
function mapStatus(v) {
  if (/cerai\s*hidup|divorc/i.test(v)) return 'Cerai Hidup';
  if (/cerai\s*mati|janda|duda|widow/i.test(v)) return 'Cerai Mati';
  if (/belum|single|lajang|not\s+married/i.test(v)) return 'Belum Menikah';
  if (/menikah|married|kawin/i.test(v)) return 'Menikah';
  return '';
}
function parseTTL(v, acc) {
  var iso = toISO(v);
  if (iso) acc.tgl = iso;
  var place = trim(v.replace(/(\d{1,2})[\s\-\/.]+([A-Za-z]+|\d{1,2})[\s\-\/.,]+(?:19|20)\d{2}/, '').replace(/(?:19|20)\d{2}-\d{2}-\d{2}/, '').replace(/^[\s,;:\/\-]+|[\s,;:\/\-]+$/g, ''));
  if (place && !/\d/.test(place)) acc.tempat = place;
}
function parsePersonal(lines, acc, left) {
  var pend = null;
  lines.forEach(function (raw) {
    var parts = raw.split('\t'), label, val;
    var m = raw.match(/^([^:\t]{2,32}?)\s*[:\t]\s*(.+)$/);
    if (pend) {
      if (!kvKey(raw.replace(/:?\s*$/, ''))) { apply(pend, raw); pend = null; return; }
      pend = null;
    }
    if (m && kvKey(m[1])) { apply(kvKey(m[1]), m[2]); return; }
    var k = kvKey(raw);
    if (k) { pend = k; return; }
    left.push(raw);
  });
  function apply(k, v) {
    v = trim(v); if (!v) return;
    if (k === 'ttl') parseTTL(v, acc);
    else if (k === 'jk') { var j = mapJK(v); if (j) acc.jk = j; }
    else if (k === 'status') { var s = mapStatus(v); if (s) acc.status = s; }
    else if (k === 'addr') acc.addr = joinAddr(acc.addr, v);
    else if (k === 'email') { var e = RE_EMAIL.exec(v); if (e && !acc.email) acc.email = e[0]; }
    else if (k === 'phone') { if (!acc.phone) acc.phone = v; }
    else if (k === 'linkedin') { if (!acc.linkedin) acc.linkedin = stripProto(v); }
    else if (k === 'web') { if (!acc.web) acc.web = stripProto(v); }
  }
}

/* ============================== pembagi tugas: entri riwayat ============================== */
function pieces(line) {
  var strong = line.split(/\t+|\s{2,}|\s[|\u2022\u00B7]\s|\s[\u2013\u2014-]\s|\s@\s|\s(?:at|di|pada)\s/i).map(trim).filter(Boolean);
  if (strong.length <= 1 && /,/.test(line)) return line.split(/\s*,\s*/).map(trim).filter(Boolean);
  return strong;
}
function isLocTok(t) { return t && t.length <= 32 && words(t).length <= 3 && !/\d/.test(t); }

/* memecah baris-baris satu bagian menjadi entri {head:[], bul:[]} */
function splitEntries(lines, o) {
  o = o || {};
  var single = o.single, out = [], cur = null, i;
  function fresh(l) {
    var dt = hasDate(l, single), full = false;
    if (dt && !single) { var d0 = extractDates(l, single); full = pieces(d0.rest).length >= 2; }
    cur = { head: [l], bul: [], dated: dt, full: full, lastTerm: true, marker: false }; out.push(cur);
  }
  function headDone(c) { return c.head.length >= 3 || (c.dated && c.head.length >= 2) || (c.full && c.head.length >= 1); }
  for (i = 0; i < lines.length; i++) {
    var L = lines[i], next = lines[i + 1];
    if (isBullet(L)) {
      if (!cur) fresh('');
      var b = unbullet(L); cur.marker = true; if (b) { cur.bul.push(b); cur.lastTerm = /[.!?;:]$/.test(b); }
      continue;
    }
    var hd = hasDate(L, single), nextHead = next != null && !isBullet(next) && hasDate(next, single);
    if (!cur) { fresh(L); continue; }
    if (!cur.bul.length && !headDone(cur)) {
      if (o.isStart && o.isStart(L, cur)) { fresh(L); continue; }
      /* tanggal di baris pertama + baris berikutnya pendek -> masih kepala entri (perusahaan/lokasi) */
      if (cur.dated && cur.head.length === 1 && (L.length > 70 || /^[a-z]/.test(L) || /[.!?]$/.test(L))) { cur.bul.push(L); cur.lastTerm = /[.!?;:]$/.test(L); continue; }
      cur.head.push(L); if (hd) cur.dated = true; continue;
    }
    /* kepala sudah lengkap atau sudah ada poin */
    var twoLine = !(cur.dated && cur.head.length === 1);
    if (hd || (twoLine && nextHead && L.length <= 80 && !/[.!?]$/.test(L)) || (o.isStart && o.isStart(L, cur))) { fresh(L); continue; }
    if (/^[a-z]/.test(L) && cur.bul.length) { cur.bul[cur.bul.length - 1] += ' ' + L; cur.lastTerm = /[.!?;:]$/.test(L); continue; }
    if (cur.bul.length && cur.marker && !cur.lastTerm) { cur.bul[cur.bul.length - 1] += ' ' + L; cur.lastTerm = /[.!?;:]$/.test(L); continue; }
    cur.bul.push(L); cur.lastTerm = /[.!?;:]$/.test(L);
  }
  return out.filter(function (e) { return e.head.some(Boolean) || e.bul.length; });
}

/* ============================== pembaca entri per jenis ============================== */
function assignWork(e) {
  var start = '', end = '', lines = [];
  e.head.forEach(function (l) {
    if (!l) return;
    var d = extractDates(l);
    if (d.found && !start && !end) { start = d.start; end = d.end; }
    lines.push(pieces(d.found ? d.rest : l));
  });
  var toks = [];
  lines.forEach(function (ps, li) { ps.forEach(function (p, pi) {
    var ri = p.search(ROLE), ci = p.search(COMP_STRONG);
    var isR = ri >= 0 && (ci < 0 || ri < ci);
    toks.push({ t: p, li: li, pi: pi, r: isR, c: !isR && COMP.test(p) });
  }); });
  var role = null, comp = null, loc = null;
  role = toks.filter(function (k) { return k.r && !k.c; })[0] || null;
  comp = toks.filter(function (k) { return k.c && k !== role; })[0] || null;
  if (!role && comp) role = toks.filter(function (k) { return k.r && k !== comp; })[0] || null;
  if (!role && !comp) {
    var l1 = lines[0] || [], l2 = lines[1] || [];
    if (lines.length >= 2) {
      comp = toks.filter(function (k) { return k.li === 0 && k.pi === 0; })[0];
      if (l1.length >= 2 && l2.length >= 1) { loc = toks.filter(function (k) { return k.li === 0 && k.pi === 1; })[0]; role = toks.filter(function (k) { return k.li === 1 && k.pi === 0; })[0]; }
      else { role = toks.filter(function (k) { return k.li === 1 && k.pi === 0; })[0]; loc = toks.filter(function (k) { return k.li === 1 && k.pi === 1; })[0]; }
    } else {
      comp = toks[0]; role = toks[1]; loc = toks[2];
    }
  } else {
    if (!comp) { var cand = toks.filter(function (k) { return k !== role; }); comp = cand[0] || null; if (cand.length > 1 && !loc) loc = cand[cand.length - 1]; if (comp === loc) loc = null; }
    if (!role) role = toks.filter(function (k) { return k !== comp && !isLocTok(k.t); })[0] || null;
  }
  if (!loc) {
    var rest = toks.filter(function (k) { return k !== role && k !== comp && isLocTok(k.t); });
    loc = rest[rest.length - 1] || null;
  }
  var cn = comp ? comp.t : '', ln2 = loc ? loc.t : '';
  if (cn && !ln2) { var cm = /^(.+?),\s*([^,]{2,32})$/.exec(cn); if (cm && isLocTok(cm[2]) && !COMP.test(cm[2])) { cn = cm[1]; ln2 = cm[2]; } }
  return { company: cn, role: role ? role.t : '', loc: ln2, start: start, end: end, bullets: e.bul.join('\n') };
}
var DEG_MAP = [[/^(?:bachelor|sarjana|s-?1)\b/i, 'S1'], [/^(?:master|magister|s-?2)\b/i, 'S2'], [/^(?:ph\.?d|doktor|doctor|s-?3)\b/i, 'S3']];
function degreeCode(t) {
  var m = DEGREE.exec(t); if (!m) return null;
  var raw = m[1], code = raw.replace(/\s+/g, '').replace(/^([SD])-?(\d)$/i, function (x, a, b) { return a.toUpperCase() + b; });
  for (var i = 0; i < DEG_MAP.length; i++) if (DEG_MAP[i][0].test(raw)) { code = DEG_MAP[i][1]; break; }
  if (/^diploma/i.test(raw)) code = 'D' + ((raw.match(/\d/) || ['3'])[0]);
  if (/^(sma|smk|smp|man|ma)$/i.test(raw)) code = raw.toUpperCase();
  if (/^high\s+school$/i.test(raw)) code = 'SMA';
  return { code: code, m: m };
}
function parseEdu(e) {
  var start = '', end = '', gpa = '', lines = [];
  e.head.forEach(function (l) {
    if (!l) return;
    var g = /(?:ipk|gpa|nilai(?:\s+akhir)?|cgpa)\s*[:\-]?\s*([0-4](?:[.,]\d{1,2})?(?:\s*\/\s*[0-4](?:[.,]0+)?)?)/i.exec(l);
    if (g) { gpa = trim(g[1].replace(/,/, '.')); l = tidyRest(l.slice(0, g.index) + '\t' + l.slice(g.index + g[0].length)); }
    var d = extractDates(l, 'end');
    if (d.found && !start && !end) { start = d.start; end = d.end; }
    lines.push(pieces(d.found ? d.rest : l));
  });
  var school = '', degree = '', field = '', loc = '', sl = -1, sp = -1;
  lines.forEach(function (ps, li) { ps.forEach(function (p, pi) { if (sl < 0 && SCHOOL.test(p)) { sl = li; sp = pi; school = p; } }); });
  if (sl < 0 && lines.length) { sl = 0; sp = 0; school = lines[0][0] || ''; }
  var rest = [];
  lines.forEach(function (ps, li) { ps.forEach(function (p, pi) {
    if (li === sl && pi === sp) return;
    if (li === sl && pi > sp && isLocTok(p) && !degreeCode(p) && !loc) { loc = p; return; }
    rest.push(p);
  }); });
  var sd = degreeCode(school);
  if (sd && /^(SMA|SMK|SMP|MAN|MA)$/.test(sd.code)) degree = sd.code;
  rest.forEach(function (t) {
    var dc = degreeCode(t);
    if (dc && !degree) {
      degree = dc.code;
      var f = t.replace(dc.m[0], ' ').replace(/^\s*(?:of\s+\w+(?:\s+\w+)?\s+)?(?:in|of)\s+/i, '').replace(/^\s*(?:jurusan|program\s+studi|prodi|major|bidang)\s+/i, '');
      f = trim(f.replace(/^[\s,\-\u2013:]+|[\s,\-\u2013:]+$/g, '').replace(/^(?:of\s+)?(?:science|arts|engineering)\s+(?:in|of)\s+/i, ''));
      if (f && !field) field = f;
    } else if (!field) field = t.replace(/^(?:jurusan|program\s+studi|prodi|major|bidang)\s*:?\s+/i, '');
    else if (!loc && isLocTok(t)) loc = t;
  });
  return { school: school, degree: degree, field: field, gpa: gpa, loc: loc, start: start, end: end };
}
function parseCerts(lines, unused) {
  var items = [], hasB = lines.some(isBullet), cur = null;
  lines.forEach(function (l) {
    var b = isBullet(l), t = b ? unbullet(l) : l;
    if (hasB) {
      if (b || !cur) { cur = [t]; items.push(cur); }
      else cur.push(t);
    } else if (cur && cur.length === 1 && !/[,|]/.test(cur[0]) && !hasDate(cur[0], 'end') && (/\b(nomor|no\.)/i.test(t) || hasDate(t, 'end')) && /[,|]/.test(t)) cur.push(t);
    else if (cur && (/^(nomor|no\.?|id|credential|berlaku|valid|diterbitkan|issued)\b/i.test(t) || /^[a-z]/.test(t) || (/^(?:\s*)$/.test(t.replace(new RegExp(DT, 'ig'), '').replace(/[\s,()\-]/g, ''))))) cur.push(t);
    else { cur = [t]; items.push(cur); }
  });
  return items.map(function (parts) {
    var txt = parts.join(', '), number = '', date = '';
    var n = /(?:nomor|no\.?|number|credential\s+id|id)\s*[:.#]?\s*([A-Za-z0-9][\w\-\/ ]*?)(?=\s*(?:,|\||;|\t|\u2013|\u2014|$|\())/i.exec(txt);
    if (n) { number = trim(n[1]); txt = txt.replace(n[0], ' '); }
    var d = extractDates(txt, 'end');
    if (d.found) { date = d.end || d.start; txt = d.rest; }
    var ps = pieces(txt.replace(/\s*,\s*/g, '\t')).filter(function (x) { return !/^(?:nomor|no\.?)$/i.test(x); });
    return { name: ps[0] || '', issuer: ps.slice(1).join(', '), number: number, date: date };
  }).filter(function (c) { return c.name; });
}
function parseSkills(lines) {
  var groups = [], cur = null;
  function grp(cat) { cur = { cat: cat, items: [] }; groups.push(cur); return cur; }
  function addList(g, txt) { txt.split(/[,;\u2022]\s*|\s+\u2022\s+/).map(trim).filter(Boolean).forEach(function (x) { g.items.push(x); }); }
  for (var i = 0; i < lines.length; i++) {
    var l = lines[i], b = isBullet(l), t = b ? unbullet(l) : l;
    if (!b && cur && cur.items.length && /^[a-z]/.test(t) && !/^[^:\t]{2,32}?\s*[:\t]\s*\S/.test(t)) { cur.items[cur.items.length - 1] += ' ' + t; continue; }
    var kv = !b && (/^([^:\t]{2,32}?)\s*[:\t]\s*(.+)$/.exec(t));
    if (kv && !/^https?$/i.test(kv[1])) { addList(grp(trim(kv[1])), kv[2]); continue; }
    if (!b && /[:]$/.test(t) && t.length <= 36) { grp(trim(t.replace(/:$/, ''))); continue; }
    if (!b && lines[i + 1] != null && isBullet(lines[i + 1]) && t.length <= 36 && !/[,]/.test(t)) { grp(t); continue; }
    if (!b && /^(hard|soft|technical|teknis)\s*skills?$|^(hard|soft)\s+skill/i.test(t)) { grp(t); continue; }
    if (!cur) grp('Skill');
    if (!b && /^[a-z]/.test(t) && cur.items.length && !/,/.test(t)) { cur.items[cur.items.length - 1] += ' ' + t; continue; }
    addList(cur, t);
  }
  function balance(items) {
    var o = [];
    items.forEach(function (x) {
      var last = o[o.length - 1];
      if (last != null && (last.match(/\(/g) || []).length > (last.match(/\)/g) || []).length) o[o.length - 1] = last + ', ' + x; else o.push(x);
    });
    return o;
  }
  return groups.filter(function (g) { return g.items.length; }).map(function (g) { return { cat: g.cat, list: balance(g.items).join(', ') }; });
}
function parseCustom(title, lines) {
  var out = [];
  lines.forEach(function (l) {
    var t = isBullet(l) ? unbullet(l) : l;
    if (!t) return;
    if (!isBullet(l) && /^[a-z]/.test(t) && out.length) out[out.length - 1] += ' ' + t; else out.push(t);
  });
  return { title: titleCase(title.replace(/:$/, '')), lines: out.join('\n') };
}

/* ============================== nama ============================== */
var NAME_RE = /^[\p{L}][\p{L}.'\u2019\-]*(?:\s+[\p{L}][\p{L}.'\u2019\-]*){0,4}$/u;
var PARTICLE = /^(bin|binti|bte|van|von|de|der|al|el|dan|da|di|la|le)$/i;
function nameOK(t) {
  if (!t || t.indexOf('\t') >= 0 || t.length > 48 || t.length < 3 || /[@\d]/.test(t) || new RegExp('^\\s*[' + BUL_SYM + ']').test(t)) return false;
  var s = t.replace(/^[\s\-\u2013\u2014_=*#|]+|[\s\-\u2013\u2014_=*#|]+$/g, '');
  if (!NAME_RE.test(s) || TITLEWORDS.test(normH(s)) || headKey(t)) return false;
  var ws = s.split(/\s+/);
  if (!ws.every(function (w) { return /^[A-Z\u00C0-\u00DE]/.test(w) || PARTICLE.test(w); })) return false;
  if (ROLE.test(s) && ws.length > 1 && !/^[A-Z\u00C0-\u00DE][a-z]+\s+[A-Z]/.test(s)) return false;
  if (COMP.test(s) && !isUpper(s) && ws.length > 2) return false;
  return true;
}
function pickName(L) {
  var best = -1, bs = -1, i;
  for (i = 0; i < L.length && i < 80; i++) {
    if (L[i].p > 0) break;
    if (!nameOK(L[i].t)) continue;
    var s = L[i].s || 0;
    if (s > bs) { bs = s; best = i; }
    if (!bs && best < 0) best = i;
  }
  return best;
}

/* ============================== parser utama ============================== */
function prep(input) {
  var out = [];
  (input || []).forEach(function (x) {
    var o = typeof x === 'string' ? { t: x } : x;
    var t = cleanLine(o.t);
    if (!t) return;
    if (/^(?:page|halaman|hal\.?)\s*\d+(?:\s*(?:of|dari|\/)\s*\d+)?$/i.test(t) || /^\d{1,2}$/.test(t)) return;
    out.push({ t: t, s: o.s || 0, p: o.p || 0 });
  });
  /* gabungkan baris yang terpotong kolom sempit: URL yang putus di "-" atau "/", dan "Juni" + "2025" */
  var monEnd = new RegExp('\\b' + MON + '\\.?$', 'i');
  for (var i = 0; i < out.length - 1; i++) {
    var a = out[i], b = out[i + 1];
    if (a.p !== b.p || a.t.indexOf('\t') >= 0 || b.t.indexOf('\t') >= 0) continue;
    if (/(?:linkedin\.com|https?:\/\/|www\.)\S*[-\/]$/i.test(a.t) && !/\s/.test(b.t)) { a.t += b.t; out.splice(i + 1, 1); i--; }
    else if (monEnd.test(a.t) && /^(?:19|20)\d{2}\b/.test(b.t)) { a.t += ' ' + b.t; out.splice(i + 1, 1); i--; }
  }
  return out;
}

function parse(input) {
  var L = prep(input), warn = [], unused = [];
  var res = {
    personal: { first: '', last: '', email: '', phone: '', linkedin: '', web: '', addr: '', summary: '', tempat: '', tgl: '', jk: '', status: '' },
    edu: [], work: [], intern: [], org: [], skills: [], certs: [], custom: [], warnings: warn, unused: unused, sections: []
  };
  if (!L.length) { warn.push('File tidak berisi teks yang bisa dibaca.'); return res; }

  /* nama */
  var ni = pickName(L), P = res.personal;
  if (ni >= 0) {
    var nm = L[ni].t.replace(/^[\s\-\u2013\u2014_=*#|]+|[\s\-\u2013\u2014_=*#|]+$/g, '');
    if (isUpper(nm)) nm = titleCase(nm);
    var nw = nm.split(/\s+/);
    P.first = nw.shift(); P.last = nw.join(' ');
    L.splice(ni, 1);
  } else warn.push('Nama tidak terdeteksi, isi manual di bagian Informasi Pribadi.');

  /* bagi per bagian */
  var pre = [], secs = [], curS = null, i;
  for (i = 0; i < L.length; i++) {
    var t = L[i].t, hk = headKey(t);
    if (hk && curS && curS.key === 'skills' && /^(hard|soft|technical)\s+skills?$/.test(hk.n)) hk = null;
    if (hk) { curS = { key: hk.key, title: hk.title, lines: [] }; secs.push(curS); continue; }
    (curS ? curS.lines : pre).push(t);
  }

  /* kontak + data pribadi + ringkasan tanpa judul */
  var left = [], accIn = { first: '', last: '', email: '', phone: '', linkedin: '', web: '', addr: '', summary: '', tempat: '', tgl: '', jk: '', status: '' };
  scanContact(pre, accIn, left);
  secs.filter(function (s) { return s.key === 'contact'; }).forEach(function (s) { var lf = []; scanContact(s.lines, accIn, lf); lf.forEach(function (x) { if (ADDR.test(x) || /,/.test(x)) accIn.addr = joinAddr(accIn.addr, x); }); });
  secs.filter(function (s) { return s.key === 'personal'; }).forEach(function (s) { var lf = []; parsePersonal(s.lines, accIn, lf); lf.forEach(function (x) { var l2 = []; scanContact([x], accIn, l2); l2.forEach(function (y) { if (y.length > 3) unused.push(y); }); }); });
  var preSummary = [];
  left.forEach(function (x) {
    var kvm = x.match(/^([^:\t]{2,32}?)\s*:\s*(.+)$/);
    if (kvm && kvKey(kvm[1])) { var tmp = []; parsePersonal([x], accIn, tmp); return; }
    var addrLike = ADDR_STRONG.test(x) || (ADDR.test(x) && x.split(',').length >= 2 && words(x).length < 12);
    if (addrLike) accIn.addr = joinAddr(accIn.addr, x);
    else if (words(x).length >= 12 || x.length > 110) preSummary.push(x);
    else if (x.split(',').length >= 3 && !ROLE.test(x)) accIn.addr = joinAddr(accIn.addr, x);
  });
  /* cadangan: cari email/telepon di seluruh dokumen bila belum ketemu */
  if (!accIn.email || !accIn.phone || !accIn.linkedin) {
    var all = { email: '', phone: '', linkedin: '', web: '', addr: '' }, trash = [];
    scanContact(L.map(function (x) { return x.t; }), all, trash);
    ['email', 'phone', 'linkedin'].forEach(function (k) { if (!accIn[k] && all[k]) accIn[k] = all[k]; });
  }
  ['email', 'phone', 'linkedin', 'web', 'addr', 'tempat', 'tgl', 'jk', 'status'].forEach(function (k) { P[k] = accIn[k] || ''; });

  /* bagian-bagian */
  var counted = {};
  secs.forEach(function (s) {
    var k = s.key, ls = s.lines;
    if (!ls.length) return;
    counted[k] = true;
    if (k === 'summary') { P.summary = (P.summary ? P.summary + ' ' : '') + ls.map(function (x) { return isBullet(x) ? unbullet(x) : x; }).join(' '); }
    else if (k === 'edu') {
      splitEntries(ls, { single: true, isStart: function (l, c) { return SCHOOL.test(l) && c.head.some(function (h) { return SCHOOL.test(h); }); } }).forEach(function (e) {
        var ed = parseEdu(e); if (ed.school || ed.degree || ed.field) res.edu.push(ed);
        e.bul.forEach(function (b) { unused.push(b); });
      });
    }
    else if (k === 'work' || k === 'intern') {
      splitEntries(ls).forEach(function (e) { var w = assignWork(e); if (w.company || w.role) res[k].push(w); });
    }
    else if (k === 'org') {
      splitEntries(ls).forEach(function (e) { var w = assignWork(e); if (w.company || w.role) res.org.push({ name: w.company, role: w.role, loc: w.loc, start: w.start, end: w.end, bullets: w.bullets }); });
    }
    else if (k === 'skills') { parseSkills(ls).forEach(function (g) { res.skills.push(g); }); }
    else if (k === 'certs') { parseCerts(ls, unused).forEach(function (c) { res.certs.push(c); }); }
    else if (k === 'custom') { var cs = parseCustom(s.title, ls); if (cs.lines) res.custom.push(cs); }
  });

  /* ringkasan tanpa judul bagian */
  if (!P.summary && preSummary.length) P.summary = preSummary.join(' ');
  P.summary = collapse(P.summary);

  /* pengalaman bertanda magang dipindah ke riwayat magang */
  var keep = [];
  res.work.forEach(function (w) { if (/\b(magang|intern(ship)?|pkl|praktik\s+kerja)\b/i.test(w.role + ' ' + w.company) && !/\bmanager|manajer\b/i.test(w.role)) res.intern.push(w); else keep.push(w); });
  res.work = keep;

  /* ringkasan temuan */
  res.sections = Object.keys(counted);
  if (!res.edu.length) warn.push('Bagian pendidikan tidak terdeteksi.');
  if (!res.work.length && !res.intern.length) warn.push('Bagian pengalaman kerja tidak terdeteksi.');
  if (!P.email && !P.phone) warn.push('Email dan telepon tidak terdeteksi.');
  if (res.work.concat(res.intern, res.org).some(function (w) { return !(w.start || w.end); })) warn.push('Sebagian riwayat tidak punya tanggal yang terbaca; periksa kolom Mulai dan Selesai.');
  return res;
}

/* ============================== pembaca file ============================== */
function extOf(name) { var m = /\.([a-z0-9]+)$/i.exec(name || ''); return m ? m[1].toLowerCase() : ''; }
function err(code, msg) { var e = new Error(msg); e.code = code; return e; }

/* ---- PDF (butuh pdf.js: lib = pdfjsLib) ---- */
function rowsOf(items) {
  var sorted = items.slice().sort(function (a, b) { return b.y - a.y || a.x - b.x; }), rows = [];
  sorted.forEach(function (it) {
    var r = rows[rows.length - 1];
    if (r && Math.abs(r.y - it.y) <= Math.max(2, 0.45 * Math.min(r.h, it.h))) { r.items.push(it); r.h = Math.max(r.h, it.h); }
    else rows.push({ y: it.y, h: it.h, items: [it] });
  });
  return rows;
}
/* celah kolom: rentang x yang hampir tidak dilintasi baris mana pun (dihitung per baris, bukan per potongan teks) */
function findGutter(items, pageW) {
  var rows = rowsOf(items);
  if (rows.length < 12) return null;
  var B = Math.ceil(pageW), cnt = [], k;
  for (k = 0; k <= B; k++) cnt[k] = 0;
  rows.forEach(function (r) {
    var mark = [];
    r.items.forEach(function (it) { var a = Math.max(0, Math.floor(it.x)), b = Math.min(B, Math.ceil(it.x + it.w)); for (var x = a; x <= b; x++) mark[x] = 1; });
    for (var x = 0; x <= B; x++) if (mark[x]) cnt[x]++;
  });
  var lim = Math.max(1, Math.floor(rows.length * 0.04)), lo = Math.floor(B * 0.15), hi = Math.floor(B * 0.85), best = null;
  for (k = lo; k <= hi; k++) {
    if (cnt[k] <= lim) {
      var st = k; while (k <= hi && cnt[k] <= lim) k++;
      if (k - st >= 12 && (!best || k - st > best.w)) best = { x: (st + k) / 2, w: k - st };
    }
  }
  if (!best) return null;
  var chars = 0, lc = 0, rc = 0, lr = {}, rr = {};
  rows.forEach(function (r, ri) { r.items.forEach(function (it) {
    chars += it.s.length;
    if (it.x + it.w / 2 < best.x) { lc += it.s.length; lr[ri] = 1; } else { rc += it.s.length; rr[ri] = 1; }
  }); });
  if (lc < chars * 0.2 || rc < chars * 0.2) return null;
  if (Object.keys(lr).length < 6 || Object.keys(rr).length < 6) return null;
  return best.x;
}
function groupLines(items) {
  var lines = rowsOf(items);
  return lines.map(function (ln) {
    ln.items.sort(function (a, b) { return a.x - b.x; });
    var s = '', prev = null;
    ln.items.forEach(function (it) {
      if (prev) {
        var gap = it.x - (prev.x + prev.w), h = Math.max(prev.h, it.h) || 10;
        if (gap > 2.5 * h) s += '\t';
        else if (gap > 0.15 * h && !/\s$/.test(s) && !/^\s/.test(it.s)) s += ' ';
      }
      s += it.s; prev = it;
    });
    return { t: s, s: Math.round(ln.h * 10) / 10 };
  });
}
async function extractPdf(lib, data) {
  var doc = await lib.getDocument({ data: data, isEvalSupported: false, useSystemFonts: true }).promise, out = [], chars = 0, p;
  for (p = 1; p <= doc.numPages; p++) {
    var page = await doc.getPage(p), vp = page.getViewport({ scale: 1 }), tc = await page.getTextContent(), items = [];
    tc.items.forEach(function (it) {
      if (it.str == null || !/\S/.test(it.str)) return;
      var tr = it.transform; if (Math.abs(tr[1]) > 0.01) return;
      items.push({ s: it.str, x: tr[4], y: tr[5], w: it.width || 0, h: Math.abs(tr[3]) || it.height || 10 });
    });
    var gx = findGutter(items, vp.width), cols = gx == null ? [items] : [
      items.filter(function (it) { return it.x + it.w / 2 < gx; }),
      items.filter(function (it) { return it.x + it.w / 2 >= gx; })
    ];
    cols.forEach(function (c) { groupLines(c).forEach(function (ln) { chars += ln.t.length; ln.p = p - 1; out.push(ln); }); });
  }
  if (chars < 30) throw err('NO_TEXT', 'PDF ini tidak punya teks yang bisa dibaca (kemungkinan hasil scan atau gambar).');
  return out;
}

/* ---- DOCX (butuh JSZip dan DOMParser) ---- */
async function extractDocx(JSZip, DOMParserCtor, data) {
  var zip = await JSZip.loadAsync(data), f = zip.file('word/document.xml');
  if (!f) throw err('BAD_DOCX', 'File Word ini tidak valid.');
  var bulletStyles = {}, sf = zip.file('word/styles.xml');
  if (sf) {
    var sx = new DOMParserCtor().parseFromString(await sf.async('string'), 'application/xml'), W0 = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', ss = sx.getElementsByTagNameNS(W0, 'style');
    for (var si = 0; si < ss.length; si++) if (ss[si].getElementsByTagNameNS(W0, 'numPr').length) bulletStyles[ss[si].getAttributeNS(W0, 'styleId') || ss[si].getAttribute('w:styleId')] = 1;
  }
  var xml = await f.async('string'), dom = new DOMParserCtor().parseFromString(xml, 'application/xml'), out = [];
  var W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  function ln(n) { return n.localName || (n.nodeName || '').replace(/^.*:/, ''); }
  function kids(n) { var a = [], c = n.firstChild; while (c) { if (c.nodeType === 1) a.push(c); c = c.nextSibling; } return a; }
  function sizeOf(p) {
    var best = 0, rs = p.getElementsByTagNameNS(W, 'sz');
    for (var i = 0; i < rs.length; i++) { var v = parseInt(rs[i].getAttributeNS(W, 'val') || rs[i].getAttribute('w:val'), 10); if (v / 2 > best) best = v / 2; }
    var st = p.getElementsByTagNameNS(W, 'pStyle')[0];
    if (!best && st && /^(title|judul|heading1)/i.test(st.getAttributeNS(W, 'val') || st.getAttribute('w:val') || '')) best = 20;
    return best;
  }
  function paraText(p, boxes) {
    var s = '';
    (function rec(n) {
      kids(n).forEach(function (c) {
        var nm = ln(c);
        if (nm === 't') s += c.textContent;
        else if (nm === 'tab' && c.parentNode && ln(c.parentNode) !== 'tabs') s += '\t';
        else if (nm === 'br' || nm === 'cr') s += '\n';
        else if (nm === 'txbxContent') boxes.push(c);
        else if (nm === 'Fallback' || nm === 'pPr' || nm === 'rPr' || nm === 'instrText') return;
        else rec(c);
      });
    })(p);
    return s;
  }
  function emitPara(p) {
    var boxes = [], t = paraText(p, boxes), sz = sizeOf(p), numbered = p.getElementsByTagNameNS(W, 'numPr').length > 0;
    var ps = p.getElementsByTagNameNS(W, 'pStyle')[0], psv = ps ? (ps.getAttributeNS(W, 'val') || ps.getAttribute('w:val') || '') : '';
    if (!numbered && psv && (bulletStyles[psv] || /^(list|daftar|bullet)/i.test(psv)) && !/^(listparagraph)$/i.test(psv) || (!numbered && /^(listbullet|listnumber)/i.test(psv))) numbered = true;
    t.split('\n').forEach(function (part, i) {
      if (!/\S/.test(part)) return;
      out.push({ t: (numbered && i === 0 && !isBullet(part) ? '\u2022 ' : '') + part, s: sz });
    });
    boxes.forEach(function (b) { walk(b); });
  }
  function cellParas(tc) { return kids(tc).filter(function (x) { return ln(x) === 'p'; }); }
  function emitTable(tbl) {
    var rows = kids(tbl).filter(function (x) { return ln(x) === 'tr'; });
    rows.forEach(function (tr) {
      var cells = kids(tr).filter(function (x) { return ln(x) === 'tc'; });
      var multi = cells.some(function (c) { return cellParas(c).filter(function (p) { return /\S/.test(p.textContent); }).length > 1 || kids(c).some(function (x) { return ln(x) === 'tbl'; }); });
      if (!multi && cells.length > 1) {
        var parts = cells.map(function (c) { var b = []; return cellParas(c).map(function (p) { return paraText(p, b); }).join(' ').replace(/\s+/g, ' ').trim(); });
        if (parts.some(Boolean)) out.push({ t: parts.filter(function (x, i) { return x || i === 0; }).join('\t'), s: 0 });
      } else cells.forEach(function (c) { walk(c); });
    });
  }
  function walk(n) {
    kids(n).forEach(function (c) {
      var nm = ln(c);
      if (nm === 'p') emitPara(c);
      else if (nm === 'tbl') emitTable(c);
      else if (nm === 'Fallback') return;
      else walk(c);
    });
  }
  var body = dom.getElementsByTagNameNS(W, 'body')[0];
  if (!body) throw err('BAD_DOCX', 'File Word ini tidak valid.');
  walk(body);
  if (out.map(function (x) { return x.t; }).join('').length < 30) throw err('NO_TEXT', 'File Word ini tidak berisi teks.');
  return out;
}

function extractTxt(text) {
  return String(text).replace(/\r/g, '').split('\n').map(function (t) { return { t: t, s: 0 }; });
}

/* file -> baris. deps: { pdfjsLib, JSZip, DOMParser }  (diisi UI setelah memuat library) */
async function readFile(file, deps) {
  var ext = extOf(file.name), buf;
  if (ext === 'txt' || ext === 'text' || ext === 'md') return extractTxt(await file.text());
  if (ext === 'pdf') { buf = new Uint8Array(await file.arrayBuffer()); return extractPdf(await deps.pdf(), buf); }
  if (ext === 'docx' || ext === 'docm' || ext === 'dotx') { buf = await file.arrayBuffer(); var z = await deps.jszip(); return extractDocx(z, deps.DOMParser || DOMParser, buf); }
  if (ext === 'doc') throw err('OLD_DOC', 'Format .doc lama belum bisa dibaca. Buka di Word lalu "Simpan sebagai" .docx atau PDF.');
  if (/^(png|jpe?g|webp|gif|bmp|heic)$/.test(ext)) throw err('IMAGE', 'Gambar belum bisa dibaca. Gunakan file PDF (bukan hasil scan), DOCX, atau TXT.');
  throw err('TYPE', 'Format file tidak didukung. Gunakan PDF, DOCX, atau TXT.');
}

return { parse: parse, readFile: readFile, extractPdf: extractPdf, extractDocx: extractDocx, extractTxt: extractTxt, headKey: headKey, extractDates: extractDates, cleanLine: cleanLine, _splitEntries: splitEntries };
});
