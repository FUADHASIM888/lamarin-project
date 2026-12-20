/* Dashboard, router antarhalaman, manajemen dokumen, galeri template, undo/redo, pintasan keyboard.
   Bekerja di atas editor lewat window.__app (didefinisikan di editor.js).
   Logika data (localStorage, migrasi, undo/redo, simpan otomatis) dipertahankan dari versi sebelumnya. */
(function () {
'use strict';
var A = window.__app, LM = window.LM; if (!A || !LM) return;
var $ = LM.$, $$ = LM.$$, esc = LM.esc, clone = LM.clone, rd = LM.rd, wr = LM.wr, ico = LM.ico;
var K = 'cvlb-docs-v2', KC = 'cvlb-cur', KF = 'cvlb-favtpl', KM = 'cvlb-migrated', KU = 'cvlb-user';
var uid = function () { return 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };

/* ---------- data ---------- */
var lib = rd(K, []), cur = localStorage.getItem(KC), unsaved = false, saveT;
if (!Array.isArray(lib)) lib = [];
var byId = function (id) { return lib.filter(function (e) { return e.id === id; })[0]; };
if (!byId(cur)) cur = null;
function store() { var ok = wr(K, lib); unsaved = !ok; if (ok && LM.store && LM.store.changed) LM.store.changed(); if (!ok) A.toast('Penyimpanan browser penuh. Hapus dokumen lama atau perkecil foto.'); return ok; }
// Migrasi satu kali: draf lama (sebelum ada dashboard) menjadi dokumen pertama
if (!localStorage.getItem(KM)) {
  try { localStorage.setItem(KM, '1'); } catch (e) {}
  var w = A.get();
  if (!lib.length && (w.nama || w.cv.first || w.cv.summary)) {
    var t = (w.doc === 'cv' ? w.cv.judul : w.judul) || 'Draf sebelumnya', n = Date.now();
    var e0 = { id: uid(), type: w.doc, name: t, fav: false, created: n, updated: n, data: clone(w) };
    lib.push(e0); cur = e0.id; store();
  }
}
if (cur) try { localStorage.setItem(KC, cur); } catch (e) {}
var fav = rd(KF, []);

/* ---------- status simpan, undo/redo ---------- */
var hist = [], hi = -1, hT, applying = false, loading = false;
function setSt(m) {
  var s = $('#sv'); if (!s) return;
  s.className = 'sv' + (m === 'busy' ? ' busy' : m === 'err' ? ' err' : '');
  var tm = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  s.lastChild.textContent = m === 'busy' ? 'Menyimpan…' : m === 'err' ? 'Gagal menyimpan' : 'Tersimpan ' + tm;
}
function sync() {
  var S = A.get(), e = byId(cur); if (!e) return;
  e.data = clone(S); e.type = S.doc; e.updated = Date.now();
  setSt(store() ? 'ok' : 'err');
}
function commit() {
  clearTimeout(hT); var j = JSON.stringify(A.get()); if (j === hist[hi]) return;
  hist = hist.slice(0, hi + 1); hist.push(j); if (hist.length > 30) hist.shift(); hi = hist.length - 1; btns();
}
function hReset() { hist = [JSON.stringify(A.get())]; hi = 0; btns(); }
function btns() { var u = $('#undo'), r = $('#redo'); if (u) u.disabled = hi <= 0; if (r) r.disabled = hi >= hist.length - 1; }
function stepH(d) {
  commit(); var n = hi + d; if (n < 0 || n >= hist.length) return;
  hi = n; applying = true; A.apply(JSON.parse(hist[hi])); applying = false; btns(); A.toast(d < 0 ? 'Dibatalkan' : 'Diulang');
}
A.onPersist = function (S, ok) {
  var f = $('#fromcv'); if (f) f.hidden = S.doc !== 'surat';
  if (!ok) { unsaved = true; setSt('err'); }
  if (loading || !cur) return;
  setSt('busy'); clearTimeout(saveT); saveT = setTimeout(sync, 400);
  if (!applying) { clearTimeout(hT); hT = setTimeout(commit, 600); }
};
window.addEventListener('beforeunload', function (e) { if (unsaved) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- aksi dokumen ---------- */
function fillLetter(d, c) {
  d.nama = ((c.first || '') + ' ' + (c.last || '')).trim(); d.email = c.email || ''; d.hp = c.phone || ''; d.alamat = c.addr || '';
  var ed = c.edu && c.edu[0]; if (ed) d.pend = ((ed.degree || '') + ' ' + (ed.field || '')).trim();
}
function cvSrc() { return lib.slice().sort(function (a, b) { return b.updated - a.updated; }).filter(function (e) { var c = e.data.cv; return c && (c.first || c.email); })[0]; }
function create(type, tpl, opt) {
  opt = opt || {};
  var d = opt.data || A.blank(); d.doc = type;
  if (opt.fromCv) { d.cv = clone(opt.fromCv.data.cv); fillLetter(d, d.cv); }
  if (tpl) { if (type === 'cv') d.cv.tpl = tpl; else d.tpl = tpl; }
  var name = opt.name || (type === 'cv' ? 'CV Baru' : 'Surat Lamaran Baru');
  d.cv.judul = d.judul = name;
  var n = Date.now(), e = { id: uid(), type: type, name: name, fav: false, created: n, updated: n, data: d };
  lib.unshift(e); store(); openDoc(e.id, opt.replace);
}
function openDoc(id, replace) {
  var e = byId(id); if (!e) return;
  cur = id; try { localStorage.setItem(KC, id); } catch (x) {}
  loading = true; A.apply(clone(e.data)); loading = false;
  hReset(); setSt('ok'); go('#/editor', replace);
}
function rename(e, name) {
  e.data.cv.judul = e.data.judul = name;
  e.name = name; e.updated = Date.now(); store();
  if (e.id === cur) { loading = true; A.apply(clone(e.data)); loading = false; }
}
function dupe(e) {
  var c = clone(e), n = Date.now(); c.id = uid(); c.name = e.name + ' (Salinan)'; c.fav = false; c.created = c.updated = n;
  c.data.cv.judul = c.data.judul = c.name;
  lib.unshift(c); store(); A.toast('Dokumen diduplikasi.');
}
function doNew(n) {
  if (n === 'cv' || n === 'surat') return create(n);
  if (n === 'fromcv') { var s = cvSrc(); return s ? create('surat', null, { fromCv: s, name: 'Surat dari CV' }) : A.toast('Belum ada CV yang terisi.'); }
  if (n === 'sample') return create('cv', null, { data: A.sample(), name: 'Contoh CV (data contoh)' });
  if (n === 'import') { create('cv', null, { name: 'CV Impor' }); setTimeout(function () { if (window.LMImport) window.LMImport.open(); }, 250); return; }
}

/* ---------- dialog ---------- */
function ask(o, cb) {
  var m = $('#dlg'); m.innerHTML = '<div class="mc" role="dialog" aria-modal="true" aria-label="' + esc(o.title) + '"><h3>' + esc(o.title) + '</h3>' + (o.msg ? '<p>' + o.msg + '</p>' : '') + (o.input != null ? '<input id="dlgin" class="dlg-in" maxlength="60" value="' + esc(o.input) + '" aria-label="' + esc(o.title) + '">' : '') +
    '<div class="btns" style="margin-top:18px;justify-content:flex-end"><button class="btn" data-close>Batal</button><button class="btn pri" id="dlgok" style="' + (o.danger ? '--b-bg:var(--bad);--b-bd:var(--bad);--b-fg:#fff;--sweep:#071B49;--sweep-fg:#fff' : '') + '">' + esc(o.ok) + '</button></div></div>';
  m.classList.add('on'); var inp = $('#dlgin'); if (inp) { inp.focus(); inp.select(); } else $('#dlgok').focus();
  var go1 = function () { var v = inp ? inp.value.trim() : true; if (inp && !v) return; m.classList.remove('on'); cb(v); };
  $('#dlgok').onclick = go1; if (inp) inp.onkeydown = function (e) { if (e.key === 'Enter') go1(); };
}
function newDialog() {
  var m = $('#dlg'), tile = function (n, i, t, d) { return '<button type="button" data-n="' + n + '">' + ico(i, 'lg') + '<b>' + t + '</b><small>' + d + '</small></button>'; };
  m.innerHTML = '<div class="mc" role="dialog" aria-modal="true" aria-label="Dokumen baru"><h3>Dokumen baru</h3><p>Pilih jenis dokumen yang ingin dibuat.</p><div class="nd">' +
    tile('cv', 'file', 'CV', 'Mulai dari CV kosong, template bisa diganti kapan saja.') + tile('import', 'down', 'Impor CV lama', 'Unggah PDF atau Word, isinya dipindahkan ke template baru.') + tile('surat', 'mail', 'Surat lamaran', 'Format baku surat lamaran kerja Indonesia.') +
    (cvSrc() ? tile('fromcv', 'down', 'Surat dari CV', 'Data pelamar terisi otomatis dari CV terakhir.') : '') + tile('sample', 'eye', 'Data contoh', 'CV berisi contoh isian untuk dicoba.') +
    '</div><div class="btns" style="margin-top:18px;justify-content:flex-end"><button class="btn" data-close>Batal</button></div></div>';
  m.classList.add('on'); var f = $('.nd button', m); if (f) f.focus();
}
$('#dlg').addEventListener('click', function (e) {
  var dlg = e.currentTarget;
  if (e.target === dlg || e.target.closest('[data-close]')) { dlg.classList.remove('on'); return; }
  var b = e.target.closest('[data-n]'); if (b) { dlg.classList.remove('on'); doNew(b.dataset.n); }
});

/* ---------- format ---------- */
var fmtD = function (t) { var d = new Date(t); return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }); };
function greet() {
  var h = new Date().getHours(), g = h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam';
  var u = (localStorage.getItem(KU) || '').trim(); return g + (u ? ', ' + u : '');
}

/* ---------- komponen ---------- */
var page = 'home', flt = 'all', srt = 'updated', q = '', tc = 'all', tq = '';
var starBtn = function (on, attr, label) { return '<button type="button" class="star ' + (on ? '' : 'off') + '" ' + attr + ' aria-pressed="' + !!on + '" aria-label="' + label + '" title="' + label + '">' + ico('star') + '</button>'; };
function docCard(e, i) {
  var cv = e.type === 'cv', it = Math.min(i || 0, 12);
  return '<article class="dc" data-id="' + e.id + '" style="--i:' + it + '"><div class="tt"><span class="badge ' + (cv ? '' : 'l') + '">' + (cv ? 'CV' : 'Surat Lamaran') + '</span>' + starBtn(e.fav, 'data-a="fav"', e.fav ? 'Hapus dari favorit' : 'Tandai favorit') + '</div>' +
    '<div class="th-wrap" data-a="open" role="button" tabindex="0" aria-label="Buka ' + esc(e.name) + '">' + LM.thumb(e.data) + '</div>' +
    '<div class="dc__b"><h4 title="' + esc(e.name) + '">' + esc(e.name) + '</h4><small><b>Diedit</b> ' + fmtD(e.updated) + '<br>Dibuat ' + fmtD(e.created) + '</small>' +
    '<div class="acts"><button type="button" class="btn pri sm open" data-a="open">' + ico('pencil') + '<span class="tx">Edit</span></button><button type="button" class="btn sm" data-a="ren" title="Ganti nama" aria-label="Ganti nama">' + ico('type') + '</button><button type="button" class="btn sm" data-a="dup" title="Duplikat" aria-label="Duplikat">' + ico('copy') + '</button><button type="button" class="btn sm danger" data-a="del" title="Hapus" aria-label="Hapus">' + ico('trash') + '</button></div></div></article>';
}
function emptyState(msg) {
  return '<div class="empty"><div class="geo" aria-hidden="true"><i></i><i></i></div><h4>' + (msg || 'Belum ada dokumen') + '</h4><p>Mulai dengan membuat CV atau surat lamaran pertama Anda. Semuanya tersimpan otomatis di perangkat ini.</p><div class="cta"><button class="btn pri" data-n="cv">' + ico('plus', 'sm') + 'Buat CV</button><button class="btn" data-n="surat">' + ico('mail', 'sm') + 'Buat surat lamaran</button></div></div>';
}
function recent() { return lib.slice().sort(function (a, b) { return b.updated - a.updated; }); }

var TPLK = null;
function tplItems() {
  if (TPLK) return TPLK;
  var items = [], kr = 0;
  Object.keys(A.CVT).forEach(function (k) { var c = A.CVT[k]; items.push({ id: 'cv:' + k, t: 'cv', k: k, n: c.n, d: c.d, cat: c.cat, color: c.cat === 'kreatif' ? LM.SW[kr++ % LM.SW.length] : '' }); });
  Object.keys(A.TPL).forEach(function (k) { items.push({ id: 'surat:' + k, t: 'surat', k: k, n: A.TPL[k].n, d: A.TPL[k].d, cat: 'surat', color: '' }); });
  return (TPLK = items);
}
function tplCard(i, idx) {
  var on = fav.indexOf(i.id) > -1, bd = i.cat === 'ats' ? '<span class="badge ats">ATS</span>' : i.cat === 'kreatif' ? '<span class="badge l">Kreatif</span>' : '<span class="badge">Surat</span>';
  return '<article class="dc tg" data-tid="' + i.id + '" style="--i:' + Math.min(idx || 0, 12) + '"><div class="tt">' + bd + starBtn(on, 'data-tf="' + i.id + '"', on ? 'Hapus dari favorit' : 'Tandai favorit') + '</div>' +
    '<div class="th-wrap" data-use="' + i.t + ':' + i.k + '" role="button" tabindex="0" aria-label="Gunakan template ' + esc(i.n) + '">' + LM.thumb(LM.sampleFor(i.t, i.k, i.color)) + '</div>' +
    '<div class="dc__b"><h4>' + esc(i.n) + '</h4><small>' + esc(i.d) + '</small><div class="acts"><button type="button" class="btn pri sm" data-use="' + i.t + ':' + i.k + '">Gunakan' + ico('arrow', 'sm go') + '</button></div></div></article>';
}
var sec = function (title, right, body, sub) { return '<section><div class="ds-h"><div><h2>' + title + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (right || '') + '</div>' + body + '</section>'; };
var alink = function (label, attr) { return '<button type="button" class="alink" ' + attr + '>' + label + ' <svg viewBox="0 0 46 12" aria-hidden="true"><path d="M0 6h45M39 1l6 5-6 5"/></svg></button>'; };

/* ---------- halaman ---------- */
function home() {
  var r = recent(), nCv = lib.filter(function (e) { return e.type === 'cv'; }).length, nS = lib.length - nCv, nF = fav.length;
  var last = r[0];
  var h = '<div class="ds-in">';
  h += '<section class="ds-hero"><div class="ds-hero__t"><span class="eyebrow">' + esc(greet()) + '</span><h1>Let\u2019s build your next <em>opportunity.</em></h1><p>Kelola CV dan surat lamaran di satu tempat. Semua perubahan tersimpan otomatis di perangkat Anda.</p><button type="button" class="btn pri lg" data-act="new">' + ico('plus') + 'Create New Document</button></div>' +
    '<div class="ds-hero__a" aria-hidden="false"><svg class="ds-geo" viewBox="0 0 260 260" aria-hidden="true"><polygon fill="#0875F9" points="100,0 260,160 260,260 100,100"/><polygon fill="#0B2D6B" points="0,100 100,100 260,260 160,260"/><rect class="sq" width="100" height="100" fill="#20A4F3"/></svg><i class="geo-bar"></i>' +
    '<svg class="geo-ar" viewBox="0 0 60 12" aria-hidden="true"><path d="M0 6h58M52 1l6 5-6 5"/></svg>' +
    (last ? '<button type="button" class="ds-hero__doc" data-a="open" data-id="' + last.id + '" aria-label="Lanjutkan ' + esc(last.name) + '"><span>Lanjutkan \u2192</span>' + LM.thumb(last.data) + '</button>' : '') + '</div></section>';
  var st = function (lb, n, sm, c, tcol) { return '<div class="ds-stat" style="--c:' + c + ';--tc:' + tcol + '"><div class="tp-r"><span class="lb">' + lb + '</span><i class="sq"></i></div><b data-count="' + n + '">0</b><small>' + sm + '</small></div>'; };
  h += sec('Overview', '', '<div class="ds-stats">' + st('Total CV', nCv, 'CV tersimpan', 'var(--yellow)', '#071B49') + st('Total Surat Lamaran', nS, 'Surat tersimpan', 'var(--teal)', '#071B49') + st('Total Dokumen', lib.length, 'Semua dokumen', 'var(--blue)', '#FFFFFF') + st('Favorite Templates', nF, 'Template &amp; dokumen favorit', 'var(--amber)', '#071B49') + '</div>');
  var qa = function (c, n, i, t, d, extra) { return '<button type="button" class="qa ' + c + '" ' + n + '><div class="t">' + ico(i, 'lg') + '<span class="arr">' + ico('up-right') + '</span></div><div><h3>' + t + '</h3><p>' + d + '</p></div></button>'; };
  h += sec('Quick actions', '', '<div class="ds-qa">' + qa('g', 'data-n="cv"', 'file', 'Create New CV', 'Mulai CV kosong dan pilih dari banyak template.') + qa('k', 'data-n="surat"', 'mail', 'Create Cover Letter', 'Surat lamaran baku dengan lampiran dan tanda tangan.') + qa('y', 'data-go="tpl"', 'layout', 'Browse Templates', 'Lihat semua template dan tandai favoritmu.') + '</div>');
  h += sec('Recent documents', r.length ? alink('Lihat semua', 'data-go="docs"') : '', r.length ? '<div class="ds-docs">' + r.slice(0, 6).map(docCard).join('') + '</div>' : emptyState());
  var pick = ['cv:ats', 'cv:biru', 'cv:ksamping', 'cv:kcapsule', 'cv:kblok', 'cv:stanford', 'surat:klasik', 'surat:eksekutif'], its = tplItems();
  var g = pick.map(function (id) { return its.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
  h += sec('Template gallery', alink('Semua template', 'data-go="tpl"'), '<div class="ds-docs tgrid">' + g.map(tplCard).join('') + '</div>');
  return h + '</div>';
}
function docsList() {
  var r = lib.filter(function (e) { return (flt === 'all' || (flt === 'fav' ? e.fav : e.type === flt)) && (!q || e.name.toLowerCase().indexOf(q) > -1); }).sort(function (a, b) { return b[srt] - a[srt]; });
  return r.length ? '<div class="ds-docs">' + r.map(docCard).join('') + '</div>' : (lib.length ? '<div class="empty"><h4>Tidak ada hasil</h4><p>Ubah kata kunci atau filter pencarian.</p></div>' : emptyState());
}
function docsPage() {
  var o = function (v, t, c) { return '<option value="' + v + '"' + (c === v ? ' selected' : '') + '>' + t + '</option>'; };
  return '<div class="ds-in"><div class="ds-h"><div><h1>My Documents</h1><p>' + lib.length + ' dokumen tersimpan di browser ini.</p></div><button type="button" class="btn pri sm" data-act="new">' + ico('plus', 'sm') + 'Baru</button></div>' +
    '<div class="bar"><label class="search"><span class="sr-only">Cari dokumen</span>' + ico('search') + '<input id="dq" type="search" placeholder="Cari dokumen…" value="' + esc(q) + '"></label>' +
    '<select id="df" aria-label="Filter jenis">' + o('all', 'Semua jenis', flt) + o('cv', 'CV', flt) + o('surat', 'Surat Lamaran', flt) + o('fav', 'Favorit', flt) + '</select>' +
    '<select id="ds" aria-label="Urutkan">' + o('updated', 'Terakhir diedit', srt) + o('created', 'Tanggal dibuat', srt) + '</select></div><div id="docList">' + docsList() + '</div></div>';
}
function tplList() {
  var items = tplItems().filter(function (i) { return (tc === 'all' || (tc === 'fav' ? fav.indexOf(i.id) > -1 : i.cat === tc)) && (!tq || (i.n + ' ' + i.d).toLowerCase().indexOf(tq) > -1); });
  return items.length ? '<div class="ds-docs tgrid">' + items.map(tplCard).join('') + '</div>' : '<div class="empty"><h4>Template tidak ditemukan</h4><p>Coba kata kunci atau filter lain.</p></div>';
}
function tplPage() {
  var chip = function (v, t) { return '<button type="button" class="chip' + (tc === v ? ' on' : '') + '" data-tc="' + v + '" aria-pressed="' + (tc === v) + '">' + t + '</button>'; };
  return '<div class="ds-in"><div class="ds-h"><div><h1>Templates</h1><p>Warna dan font bisa diubah di editor setelah template dipilih. Label ATS berarti satu kolom tanpa elemen yang sulit dibaca sistem; itu bukan jaminan lolos seleksi.</p></div></div>' +
    '<div class="bar"><label class="search"><span class="sr-only">Cari template</span>' + ico('search') + '<input id="tq" type="search" placeholder="Cari template…" value="' + esc(tq) + '"></label></div>' +
    '<div class="chips2" id="tplChips">' + chip('all', 'Semua') + chip('fav', 'Favorit') + chip('ats', 'ATS-Friendly') + chip('kreatif', 'Kreatif') + chip('surat', 'Surat Lamaran') + '</div><div id="tplList">' + tplList() + '</div></div>';
}
function favPage() {
  var d = recent().filter(function (e) { return e.fav; }), t = tplItems().filter(function (i) { return fav.indexOf(i.id) > -1; });
  var emp = function (m, go, l) { return '<div class="empty"><h4>' + m + '</h4><p>Tekan ikon bintang pada kartu untuk menandai favorit.</p><div class="cta"><button class="btn" data-go="' + go + '">' + l + '</button></div></div>'; };
  return '<div class="ds-in"><div class="ds-h"><div><h1>Favorites</h1><p>Dokumen dan template yang Anda tandai.</p></div></div>' +
    sec('Dokumen favorit', '', d.length ? '<div class="ds-docs">' + d.map(docCard).join('') + '</div>' : emp('Belum ada dokumen favorit', 'docs', 'Buka My Documents')) +
    sec('Template favorit', '', t.length ? '<div class="ds-docs tgrid">' + t.map(tplCard).join('') + '</div>' : emp('Belum ada template favorit', 'tpl', 'Jelajahi template')) + '</div>';
}
function usage() { try { return (JSON.stringify(lib).length / 1024).toFixed(0) + ' KB'; } catch (e) { return '-'; } }
function setPage() {
  var m = LM.theme.mode(), sg = function (v, t) { return '<button type="button" data-m="' + v + '" class="' + (m === v ? 'on' : '') + '">' + t + '</button>'; };
  return '<div class="ds-in"><div class="ds-h"><div><h1>Settings</h1><p>Atur tampilan dan kelola data yang tersimpan di browser ini.</p></div></div><div class="set">' +
    '<div id="acct"></div>' + (LM.auth && LM.auth.enabled ? '' : '<div class="set-c"><h3>Profil</h3><p>Nama dipakai untuk sapaan di dashboard. Tidak dikirim ke mana pun.</p><label class="sr-only" for="setName">Nama</label><input id="setName" class="dlg-in" maxlength="30" placeholder="Nama Anda" value="' + esc(localStorage.getItem(KU) || '') + '"></div>') +
    '<div class="set-c"><h3>Tampilan</h3><p>Pilih mode terang, gelap, atau ikuti pengaturan sistem.</p><div class="seg" id="setTheme" role="group" aria-label="Mode tampilan">' + sg('light', 'Terang') + sg('dark', 'Gelap') + sg('system', 'Sistem') + '</div></div>' +
    '<div class="set-c"><h3>Data &amp; cadangan</h3><p>' + lib.length + ' dokumen \u00b7 sekitar ' + usage() + ' di localStorage. Simpan cadangan sebelum membersihkan data browser.</p><div class="btns"><button type="button" class="btn" data-act="export">' + ico('download', 'sm') + 'Ekspor cadangan</button><button type="button" class="btn" data-act="import">' + ico('upload', 'sm') + 'Impor cadangan</button></div></div>' +
    '<div class="set-c"><h3>Pintasan keyboard</h3><div class="kbd"><kbd>Ctrl + S</kbd><span>Simpan sekarang</span><kbd>Ctrl + Z / Y</kbd><span>Undo / redo (di luar kolom teks)</span><kbd>Alt + H</kbd><span>Kembali ke dashboard</span><kbd>Ctrl + P</kbd><span>Cetak dokumen</span></div></div></div></div>';
}
var CRUMB = { home: 'Overview', docs: 'My Documents', tpl: 'Templates', fav: 'Favorites', set: 'Settings' };
function render() {
  var m = $('#dsMain'), st = m.scrollTop;
  m.innerHTML = page === 'home' ? home() : page === 'docs' ? docsPage() : page === 'tpl' ? tplPage() : page === 'fav' ? favPage() : setPage();
  m.scrollTop = st; after(m);
}
function after(m) { if (page === 'set' && LM.auth) LM.auth.mountAccount($('#acct')); LM.fitThumbs(m); LM.count(m); counts(); LM.theme.sync(); }
function counts() {
  $('#cntDocs').textContent = lib.length;
  var n = lib.filter(function (e) { return e.fav; }).length + fav.length; $('#cntFav').textContent = n;
  $('#cntFav').hidden = !n; $('#cntDocs').hidden = !lib.length;
  $('#resume').hidden = !cur;
}
function syncNav() {
  $$('#dsNav .nv[data-p]').forEach(function (b) { var on = b.dataset.p === page; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  var a = $('#dsNav .nv.on'), ind = $('#dsInd');
  if (a) { ind.style.setProperty('--y', a.offsetTop + 'px'); ind.style.setProperty('--o', 1); }
  $('#dsCrumb').textContent = CRUMB[page];
}

/* ---------- router antarhalaman: #/ (landing) · #/app/... (dashboard) · #/editor ---------- */
var body = document.body, view = body.dataset.view, lastDash = '#/app', trans = false, again = false;
var SLUG = { home: '', docs: '/docs', tpl: '/templates', fav: '/favorites', set: '/settings' };
var PAGE = { '': 'home', overview: 'home', docs: 'docs', templates: 'tpl', favorites: 'fav', settings: 'set' };
function go(h, replace) {
  if (location.hash === h) { route(); return; }
  if (replace) location.replace(h); else location.hash = h;
}
function parse() {
  var h = location.hash || '', m;
  if ((m = h.match(/^#\/(login|register|forgot|reset)$/))) return { v: 'auth', m: m[1] };
  if (/^#\/editor/.test(h)) return { v: 'editor' };
  if ((m = h.match(/^#\/app(?:\/([^/]*)(?:\/([^/]*))?)?$/))) {
    if (m[1] === 'new') return { v: 'dash', act: 'new', t: m[2] };
    return { v: 'dash', p: PAGE[m[1] || ''] || 'home' };
  }
  return { v: 'landing', a: h.replace(/^#/, '') };
}
function resolve() {
  var r = parse();
  if (r.act === 'new') { history.replaceState(null, '', '#/app'); r = { v: 'dash', p: page, act: 'new', t: r.t }; }
  if (r.v === 'editor' && !(cur && byId(cur))) { history.replaceState(null, '', '#/app'); r = { v: 'dash', p: page }; }
  var au = LM.auth;
  if (au && au.required()) {
    if ((r.v === 'dash' || r.v === 'editor') && !au.user()) { history.replaceState(null, '', '#/login'); r = { v: 'auth', m: 'login' }; }
    else if (r.v === 'auth' && au.user() && r.m !== 'reset') { history.replaceState(null, '', '#/app'); r = { v: 'dash', p: page }; }
  }
  return r;
}
function show(r) {
  view = body.dataset.view = r.v;
  document.title = r.v === 'auth' ? 'Masuk \u2014 Lamarin' : r.v === 'landing' ? 'Lamarin \u2014 CV & Surat Lamaran Builder' : r.v === 'dash' ? 'Dashboard \u2014 Lamarin' : 'Editor \u2014 Lamarin';
  $('#dash').classList.remove('open'); $('#dsBurger').setAttribute('aria-expanded', 'false');
  if (r.v === 'dash') {
    page = r.p || page; lastDash = location.hash || '#/app';
    if (cur) { clearTimeout(saveT); if (!loading) sync(); }
    render(); syncNav(); window.scrollTo(0, 0); $('#dsMain').scrollTop = 0; $('#dsMain').focus({ preventScroll: true });
  } else if (r.v === 'auth') { LM.auth.render(r.m); window.scrollTo(0, 0); }
  else if (r.v === 'editor') { window.scrollTo(0, 0); setTimeout(A.fit, 60); }
  else { window.scrollTo(0, 0); if (LM.onLanding) LM.onLanding(r.a); }
}
function route(first) {
  var r = resolve();
  if (r.act === 'new') { create(r.t === 'surat' ? 'surat' : 'cv', null, { replace: true }); return; }
  if (r.v === view && !first) {
    if (r.v === 'dash') { page = r.p || page; lastDash = location.hash || '#/app'; render(); syncNav(); $('#dsMain').scrollTop = 0; $('#dash').classList.remove('open'); }
    else if (r.v === 'auth') LM.auth.render(r.m);
    else if (r.v === 'landing' && LM.onLanding) LM.onLanding(r.a);
    return;
  }
  if (first || LM.reduced) { show(r); return; }
  if (trans) { again = true; return; }
  trans = true; var c = $('#curtain'); c.classList.remove('leave'); c.classList.add('cover');
  setTimeout(function () {
    show(resolve()); c.classList.remove('cover'); c.classList.add('leave');
    setTimeout(function () { c.classList.remove('leave'); trans = false; if (again) { again = false; route(); } }, 360);
  }, 420);
}
window.addEventListener('hashchange', function () { route(); });
LM.go = go;
LM.ask = ask;
LM.store = {
  all: function () { return lib; }, curId: function () { return cur; }, inEditor: function () { return view === 'editor'; }, changed: null,
  set: function (l) { lib = l; if (cur && !byId(cur)) { cur = null; try { localStorage.removeItem(KC); } catch (e) {} } wr(K, lib); if (view === 'dash') render(); },
  render: function () { if (view === 'dash') render(); }
};
function showDash() { if (cur) { clearTimeout(saveT); sync(); } go(lastDash || '#/app'); }

/* ---------- interaksi dashboard ---------- */
var dash = $('#dash');
function setFav(el, on, label) { el.classList.toggle('off', !on); el.setAttribute('aria-pressed', on); el.setAttribute('aria-label', label); el.title = label; }
dash.addEventListener('click', function (ev) {
  var t = ev.target;
  var c;
  if ((c = t.closest('#dsScrim'))) { dash.classList.remove('open'); $('#dsBurger').setAttribute('aria-expanded', 'false'); return; }
  if ((c = t.closest('#dsBurger'))) { var o = dash.classList.toggle('open'); c.setAttribute('aria-expanded', o); return; }
  if ((c = t.closest('#dsNew')) || (c = t.closest('[data-act=new]'))) { newDialog(); return; }
  if ((c = t.closest('#resume'))) { go('#/editor'); return; }
  if ((c = t.closest('.nv[data-p]'))) { go('#/app' + SLUG[c.dataset.p]); return; }
  if ((c = t.closest('[data-go]'))) { go('#/app' + SLUG[c.dataset.go]); return; }
  if ((c = t.closest('[data-n]'))) { dash.classList.remove('open'); doNew(c.dataset.n); return; }
  if ((c = t.closest('[data-m]'))) { LM.theme.set(c.dataset.m); return; }
  if ((c = t.closest('[data-act=export]'))) { exportBackup(); return; }
  if ((c = t.closest('[data-act=import]'))) { importBackup(); return; }
  if ((c = t.closest('[data-tc]'))) { tc = c.dataset.tc; $$('#tplChips .chip').forEach(function (b) { var on = b.dataset.tc === tc; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); listUpdate('#tplList', tplList()); return; }
  if ((c = t.closest('[data-tf]'))) {
    var id = c.dataset.tf, i = fav.indexOf(id); if (i > -1) fav.splice(i, 1); else fav.push(id); wr(KF, fav);
    if (page === 'fav') render(); else { $$('[data-tf="' + id + '"]').forEach(function (b) { setFav(b, i === -1, i === -1 ? 'Hapus dari favorit' : 'Tandai favorit'); }); counts(); }
    return;
  }
  if ((c = t.closest('[data-use]'))) { var u = c.dataset.use.split(':'); var it = tplItems().filter(function (x) { return x.id === c.dataset.use; })[0]; var d = A.blank(); if (it && it.color && u[0] === 'cv') d.cv.color = it.color; create(u[0], u[1], { data: d }); return; }
  var card = t.closest('.dc[data-id]'), btn = t.closest('[data-a]'); if (!btn) return;
  var e = byId((card && card.dataset.id) || btn.dataset.id); if (!e) return;
  var a = btn.dataset.a;
  if (a === 'open') openDoc(e.id);
  else if (a === 'fav') { e.fav = !e.fav; store(); if (page === 'fav') render(); else { setFav(btn, e.fav, e.fav ? 'Hapus dari favorit' : 'Tandai favorit'); counts(); } }
  else if (a === 'dup') { dupe(e); render(); }
  else if (a === 'ren') ask({ title: 'Ganti nama dokumen', input: e.name, ok: 'Simpan' }, function (v) { rename(e, v); render(); });
  else if (a === 'del') ask({ title: 'Hapus dokumen?', msg: '\u201c' + esc(e.name) + '\u201d akan dihapus permanen dan tidak bisa dikembalikan.', ok: 'Hapus', danger: true }, function () {
    lib = lib.filter(function (x) { return x.id !== e.id; }); if (cur === e.id) { cur = null; try { localStorage.removeItem(KC); } catch (x) {} } store(); render(); A.toast('Dokumen dihapus.');
  });
});
function listUpdate(sel, html) { var el = $(sel); if (!el) return; el.innerHTML = html; LM.fitThumbs(el); }
dash.addEventListener('keydown', function (e) {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  var w = e.target.closest('.th-wrap'); if (w && e.target === w) { e.preventDefault(); w.click(); }
});
dash.addEventListener('input', function (e) {
  if (e.target.id === 'dq') { q = e.target.value.toLowerCase(); listUpdate('#docList', docsList()); }
  else if (e.target.id === 'tq') { tq = e.target.value.toLowerCase(); listUpdate('#tplList', tplList()); }
  else if (e.target.id === 'setName') { try { localStorage.setItem(KU, e.target.value.trim()); } catch (x) {} }
});
dash.addEventListener('change', function (e) { if (e.target.id === 'df') flt = e.target.value; else if (e.target.id === 'ds') srt = e.target.value; else return; listUpdate('#docList', docsList()); });
$('#dsDate').textContent = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/* ---------- cadangan ---------- */
function exportBackup() {
  var data = JSON.stringify({ app: 'lamarin', v: 1, exported: new Date().toISOString(), docs: lib, favTpl: fav, user: localStorage.getItem(KU) || '' });
  var u = URL.createObjectURL(new Blob([data], { type: 'application/json' })), a = document.createElement('a');
  a.href = u; a.download = 'lamarin-cadangan-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(u); }, 4000); A.toast('Cadangan diunduh.');
}
function importBackup() {
  var f = document.createElement('input'); f.type = 'file'; f.accept = 'application/json,.json';
  f.onchange = function () {
    var file = f.files && f.files[0]; if (!file) return;
    var fr = new FileReader();
    fr.onload = function () {
      var j; try { j = JSON.parse(fr.result); } catch (x) { A.toast('File cadangan tidak valid.'); return; }
      var docs = j && Array.isArray(j.docs) ? j.docs.filter(function (d) { return d && d.id && d.data && (d.type === 'cv' || d.type === 'surat') && typeof d.name === 'string'; }) : [];
      var fresh = docs.filter(function (d) { return !byId(d.id); });
      if (!docs.length) { A.toast('Tidak ada dokumen pada file cadangan.'); return; }
      ask({ title: 'Impor cadangan?', msg: fresh.length + ' dokumen baru akan ditambahkan. ' + (docs.length - fresh.length) + ' dokumen yang sudah ada dilewati.', ok: 'Impor' }, function () {
        fresh.forEach(function (d) { lib.push(d); });
        if (Array.isArray(j.favTpl)) j.favTpl.forEach(function (x) { if (typeof x === 'string' && fav.indexOf(x) < 0) fav.push(x); });
        wr(KF, fav); store(); render(); A.toast(fresh.length + ' dokumen diimpor.');
      });
    };
    fr.readAsText(file);
  };
  f.click();
}

/* ---------- tambahan di editor ---------- */
var sv = document.createElement('span'); sv.className = 'sv'; sv.id = 'sv'; sv.innerHTML = '<i></i><span>Tersimpan</span>'; $('#topmeta').appendChild(sv);
[['undo', 'undo', 'Batalkan (Ctrl+Z)', -1], ['redo', 'redo', 'Ulangi (Ctrl+Y)', 1]].forEach(function (x) {
  var b = document.createElement('button'); b.type = 'button'; b.id = x[0]; b.className = 'ibtn'; b.innerHTML = ico(x[1], 'sm'); b.title = x[2]; b.setAttribute('aria-label', x[2]); b.disabled = true;
  b.addEventListener('click', function () { stepH(x[3]); }); $('#topact').insertBefore(b, $('#reset'));
});
var home1 = document.createElement('button'); home1.className = 'railbtn'; home1.title = 'Dashboard (Alt+H)'; home1.setAttribute('aria-label', 'Dashboard'); home1.innerHTML = ico('grid');
$('.rail').insertBefore(home1, $('.rail .logo').nextSibling); home1.addEventListener('click', showDash); $('.rail .logo').addEventListener('click', showDash);
$('#backdash').addEventListener('click', showDash);
$('#judul').addEventListener('input', function (ev) { var e = byId(cur), S = A.get(); if (!e || !ev.target.value.trim()) return; e.name = ev.target.value; S.cv.judul = S.judul = e.name; });
var t0 = document.createElement('button'); t0.type = 'button'; t0.innerHTML = ico('grid', 'sm') + 'Dashboard'; t0.addEventListener('click', showDash); $('.tabs').insertBefore(t0, $('#t1'));
$('#printbtn').addEventListener('click', function () { window.print(); });
$('#fromcv').addEventListener('click', function () {
  var S = A.get(); if (!(S.cv.first || S.cv.email)) { A.toast('CV masih kosong. Isi data CV dulu.'); return; }
  fillLetter(S, S.cv); A.apply(S); A.toast('Data pelamar diisi dari CV. Bisa dibatalkan dengan Ctrl+Z.');
});

/* ---------- pintasan keyboard ---------- */
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    var m = $$('.modal.on'); if (m.length) { m[m.length - 1].classList.remove('on'); return; }
    if (dash.classList.contains('open')) { dash.classList.remove('open'); $('#dsBurger').setAttribute('aria-expanded', 'false'); }
    return;
  }
  if (body.dataset.view !== 'editor') return;
  var mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), tag = (e.target.tagName || '').toLowerCase(), typing = tag === 'input' || tag === 'textarea' || tag === 'select';
  if (mod && k === 's') { e.preventDefault(); clearTimeout(saveT); sync(); A.toast('Tersimpan.'); }
  else if (e.altKey && k === 'h') { e.preventDefault(); showDash(); }
  else if (mod && !typing && k === 'z') { e.preventDefault(); stepH(e.shiftKey ? 1 : -1); }
  else if (mod && !typing && k === 'y') { e.preventDefault(); stepH(1); }
});

/* ---------- mulai ---------- */
hReset(); setSt('ok'); counts();
if (LM.auth && LM.auth.pending) { body.dataset.view = 'wait'; LM.auth.ready.then(function () { route(true); }); } else route(true);
})();
