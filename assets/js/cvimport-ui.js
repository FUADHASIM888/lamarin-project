/* Lamarin - antarmuka impor CV (modal pilih file -> tinjau -> pindahkan ke template).
   Parser ada di cvimport.js. Semua teks dari file dimasukkan lewat textContent, tidak pernah innerHTML. */
(function () {
'use strict';
var A = window.__app, I = window.LMCVImport;
if (!A || !I) return;

var MAX = 10 * 1024 * 1024, modal = null, parsed = null, fileName = '', busyToken = 0;

/* ---------- memuat library hanya saat dibutuhkan ---------- */
var loaded = {};
function loadScript(src) {
  if (loaded[src]) return loaded[src];
  loaded[src] = new Promise(function (res, rej) {
    var s = document.createElement('script');
    s.src = src; s.onload = function () { res(); };
    s.onerror = function () { s.remove(); delete loaded[src]; rej(new Error('LIB')); };
    document.head.appendChild(s);
  });
  return loaded[src];
}
var deps = {
  DOMParser: window.DOMParser,
  pdf: function () {
    if (window.pdfjsLib && window.pdfjsLib.getDocument) return Promise.resolve(window.pdfjsLib);
    return loadScript('assets/vendor/pdf.min.js').then(function () {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/vendor/pdf.worker.min.js';
      return window.pdfjsLib;
    });
  },
  jszip: function () {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    return loadScript('assets/vendor/jszip.min.js').then(function () { return window.JSZip; });
  }
};

/* ---------- elemen kecil ---------- */
function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function btn(txt, cls, fn) { var b = el('button', 'btn' + (cls ? ' ' + cls : ''), txt); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; }

function ensure() {
  if (modal) return modal;
  modal = el('div', 'modal'); modal.id = 'm-import';
  modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  document.body.appendChild(modal);
  return modal;
}
function frame(title, sub) {
  var m = ensure(); m.innerHTML = '';
  var mc = el('div', 'mc imp'); mc.setAttribute('role', 'dialog'); mc.setAttribute('aria-modal', 'true'); mc.setAttribute('aria-label', title);
  mc.appendChild(el('h3', null, title));
  if (sub) mc.appendChild(el('p', null, sub));
  m.appendChild(mc); m.classList.add('on');
  return mc;
}
function close() { busyToken++; if (modal) modal.classList.remove('on'); }

/* ---------- langkah 1: pilih file ---------- */
function pick(msg) {
  var mc = frame('Impor CV', 'Pilih CV yang sudah Anda punya. Isinya dibaca di perangkat ini (tidak diunggah ke server), lalu dipindahkan ke template baru di Lamarin.');
  var inp = el('input'); inp.type = 'file'; inp.id = 'imp-file'; inp.accept = '.pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain'; inp.hidden = true;
  var dz = el('label', 'imp-drop'); dz.htmlFor = 'imp-file'; dz.tabIndex = 0;
  dz.appendChild(el('b', null, 'Seret file ke sini atau klik untuk memilih'));
  dz.appendChild(el('span', null, 'PDF, DOCX, atau TXT, maksimal 10 MB'));
  dz.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
  ['dragenter', 'dragover'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('over'); }); });
  dz.addEventListener('drop', function (e) { var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) handle(f); });
  inp.addEventListener('change', function () { var f = inp.files && inp.files[0]; inp.value = ''; if (f) handle(f); });
  mc.appendChild(inp); mc.appendChild(dz);
  if (msg) { var er = el('div', 'imp-err', msg); er.setAttribute('role', 'alert'); mc.appendChild(er); }
  var note = el('p', 'imp-note');
  note.appendChild(document.createTextNode('Yang bisa dibaca: PDF yang teksnya bisa diblok (dari Word, Google Docs, atau hasil cetak ke PDF) dan file Word .docx. '));
  note.appendChild(el('b', null, 'Tidak bisa: '));
  note.appendChild(document.createTextNode('PDF hasil scan atau foto, dan PDF yang diunduh dari tombol "PDF" Lamarin (berisi gambar). Untuk CV buatan Lamarin, unduh sebagai Word lalu impor file Word-nya.'));
  mc.appendChild(note);
  var bt = el('div', 'btns'); bt.style.cssText = 'margin-top:16px;justify-content:flex-end';
  bt.appendChild(btn('Batal', '', close)); mc.appendChild(bt);
  setTimeout(function () { dz.focus(); }, 30);
}

function handle(file) {
  if (file.size > MAX) return pick('File terlalu besar (maksimal 10 MB).');
  fileName = file.name;
  var token = ++busyToken, mc = frame('Membaca CV…', file.name);
  var sp = el('div', 'imp-busy'); sp.setAttribute('role', 'status'); sp.textContent = 'Mengenali bagian-bagian CV…'; mc.appendChild(sp);
  I.readFile(file, deps).then(function (lines) {
    if (token !== busyToken) return;
    parsed = I.parse(lines);
    review();
  }).catch(function (e) {
    if (token !== busyToken) return;
    var m = e && e.code ? e.message : (e && e.message === 'LIB' ? 'Komponen pembaca file gagal dimuat. Pastikan folder assets/vendor ikut ter-ekstrak.' : 'File ini tidak bisa dibaca. Coba simpan ulang sebagai PDF atau DOCX.');
    pick(m);
  });
}

/* ---------- langkah 2: tinjau ---------- */
function row(k, v) { var r = el('div', 'imp-row'); r.appendChild(el('span', null, k)); r.appendChild(el('b', v ? null : 'no', v || 'tidak ditemukan')); return r; }
function list(title, items, fmt) {
  var d = el('div', 'imp-list');
  var h = el('div', 'imp-h'); h.appendChild(el('span', null, title)); h.appendChild(el('b', items.length ? null : 'no', String(items.length))); d.appendChild(h);
  items.slice(0, 4).forEach(function (it) { var t = fmt(it); if (t) d.appendChild(el('small', null, t)); });
  if (items.length > 4) d.appendChild(el('small', null, '+ ' + (items.length - 4) + ' lainnya'));
  return d;
}
function join(a, sep) { return a.filter(function (x) { return x && String(x).trim(); }).join(sep); }
function review() {
  var p = parsed, P = p.personal, S = A.get(), cvHas = !!(S.cv.first || S.cv.email || S.cv.edu.length || S.cv.work.length);
  var mc = frame('Hasil bacaan CV', fileName);
  var name = join([P.first, P.last], ' ');
  var box = el('div', 'imp-sum');
  box.appendChild(row('Nama', name)); box.appendChild(row('Email', P.email)); box.appendChild(row('Telepon', P.phone));
  box.appendChild(row('Alamat', P.addr)); box.appendChild(row('Ringkasan', P.summary ? P.summary.length + ' karakter' : ''));
  mc.appendChild(box);
  var ls = el('div', 'imp-lists');
  ls.appendChild(list('Pendidikan', p.edu, function (x) { return join([x.school, join([x.degree, x.field], ' ')], ' · '); }));
  ls.appendChild(list('Pengalaman kerja', p.work, function (x) { return join([x.role, x.company], ' · '); }));
  ls.appendChild(list('Magang', p.intern, function (x) { return join([x.role, x.company], ' · '); }));
  ls.appendChild(list('Organisasi', p.org, function (x) { return join([x.role, x.name], ' · '); }));
  ls.appendChild(list('Skill', p.skills, function (x) { return x.cat; }));
  ls.appendChild(list('Sertifikasi', p.certs, function (x) { return x.name; }));
  if (p.custom.length) ls.appendChild(list('Bagian lain', p.custom, function (x) { return x.title; }));
  mc.appendChild(ls);
  if (p.warnings.length) {
    var w = el('div', 'imp-warn'); w.appendChild(el('b', null, 'Perlu dicek setelah dipindahkan'));
    p.warnings.forEach(function (t) { w.appendChild(el('div', null, '• ' + t)); });
    mc.appendChild(w);
  }
  if (p.unused.length) mc.appendChild(el('p', 'imp-note', p.unused.length + ' baris tidak punya kolom yang cocok dan tidak ikut dipindahkan.'));

  /* template tujuan */
  var f1 = el('div', 'f'), l1 = el('label', null, 'Pindahkan ke template'); l1.htmlFor = 'imp-tpl';
  var sel = el('select'); sel.id = 'imp-tpl';
  [['ats', 'Template ATS'], ['kreatif', 'Template Kreatif']].forEach(function (g) {
    var og = el('optgroup'); og.label = g[1];
    Object.keys(A.CVT).filter(function (k) { return A.CVT[k].cat === g[0]; }).forEach(function (k) { var o = el('option', null, A.CVT[k].n); o.value = k; if (k === S.cv.tpl) o.selected = true; og.appendChild(o); });
    sel.appendChild(og);
  });
  f1.appendChild(l1); f1.appendChild(sel); mc.appendChild(f1);

  /* mode */
  var mode = cvHas ? 'merge' : 'replace';
  if (cvHas) {
    var g = el('div', 'imp-mode'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', 'Cara memindahkan');
    [['merge', 'Gabungkan', 'Isi kolom yang masih kosong dan tambah riwayat baru. Data yang sudah ada tidak diubah.'], ['replace', 'Ganti isi CV', 'Riwayat (pendidikan, kerja, dan seterusnya) diganti dengan isi file. Bisa dibatalkan dengan Ctrl+Z.']].forEach(function (o) {
      var lb = el('label'), r = el('input'); r.type = 'radio'; r.name = 'imp-mode'; r.value = o[0]; r.checked = o[0] === mode;
      r.addEventListener('change', function () { mode = o[0]; });
      var tx = el('span'); tx.appendChild(el('b', null, o[1])); tx.appendChild(el('small', null, o[2]));
      lb.appendChild(r); lb.appendChild(tx); g.appendChild(lb);
    });
    mc.appendChild(g);
  }
  var lt = el('label', 'imp-chk'), cb = el('input'); cb.type = 'checkbox'; cb.checked = true;
  lt.appendChild(cb); lt.appendChild(el('span', null, 'Isi juga data pelamar di surat lamaran (hanya kolom yang masih kosong)'));
  mc.appendChild(lt);

  var bt = el('div', 'btns'); bt.style.cssText = 'margin-top:18px;justify-content:space-between';
  bt.appendChild(btn('Pilih file lain', '', function () { pick(); }));
  var rt = el('span', 'btns');
  rt.appendChild(btn('Batal', '', close));
  var ok = btn('Pindahkan ke template', 'pri', function () {
    A.importCV(parsed, { mode: mode, tpl: sel.value, letter: cb.checked });
    var t = document.getElementById('judul');
    if (t && /^(CV Baru|CV Impor|My CV)$/.test(t.value.trim()) && name) { t.value = 'CV ' + name; t.dispatchEvent(new Event('input', { bubbles: true })); }
    close(); A.toast('CV dipindahkan ke template ' + A.CVT[sel.value].n + '. Periksa tiap bagian, lalu rapikan bila perlu.');
  });
  rt.appendChild(ok); bt.appendChild(rt); mc.appendChild(bt);
  setTimeout(function () { ok.focus(); }, 30);
}

window.LMImport = { open: function () { parsed = null; pick(); }, _parse: function (lines) { return I.parse(lines); } };
})();
