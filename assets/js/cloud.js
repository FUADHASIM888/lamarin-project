/* Penyimpanan cloud: menyinkronkan pustaka dokumen (localStorage) dengan Supabase.
   - localStorage tetap menjadi cache cepat; cloud adalah salinan utama saat login.
   - Migrasi dokumen lama hanya berjalan setelah persetujuan pengguna dan diverifikasi.
   - Salinan lokal TIDAK dihapus oleh migrasi. Cache dibersihkan hanya saat keluar, setelah semuanya tersinkron. */
(function () {
'use strict';
var LM = window.LM, A = window.__app, auth = LM.auth, S = LM.store;
if (!auth || !auth.enabled || !S) return;
var esc = LM.esc, rd = LM.rd, wr = LM.wr;
var KS = 'cvlb-sync-v1', KPARK = 'cvlb-park-', KEYS = ['cvlb-docs-v2', 'cvlb-cur', 'lamaran-v1', 'cvlb-favtpl', 'cvlb-sync-v1', 'cvlb-migrated', 'cvlb-user', 'cvlb-fail'];
var st = rd(KS, { owner: null, map: {}, skip: {} }), ready = false, timer = null, running = false, again = false, lastPull = 0;
var cloud = LM.cloud = { status: 'idle' };
var fp = function (e) { return e.name + '|' + (e.fav ? 1 : 0) + '|' + e.updated; };
var save = function () { wr(KS, st); };
var table = function (e) { return e.type === 'surat' ? 'cover_letters' : 'cv_documents'; };
var sb = function () { return auth.client(); };
function setStatus(s) {
  cloud.status = s; var el = LM.$('#dsUserS'); if (!el) return;
  el.textContent = { idle: '', busy: 'Menyinkronkan\u2026', ok: 'Tersimpan di cloud', err: 'Gagal sinkron, akan dicoba lagi' }[s] || ''; el.dataset.s = s;
}

/* ---------- pemetaan dokumen <-> baris database ---------- */
function toRow(e, uid) {
  var d = e.data || {}, base = {
    user_id: uid, client_id: e.id, name: String(e.name || 'Tanpa judul').slice(0, 200) || 'Tanpa judul',
    data: d, favorite: !!e.fav, created_at: new Date(e.created || Date.now()).toISOString()
  };
  if (e.type === 'surat') { base.template = String(d.tpl || '').slice(0, 64); base.language = 'id'; }
  else { base.template = String((d.cv && d.cv.tpl) || '').slice(0, 64); }
  return base;
}
function fromRow(r, type) {
  return { id: r.client_id || r.id, type: type, name: r.name, fav: !!r.favorite, created: Date.parse(r.created_at), updated: Date.parse(r.updated_at), data: r.data || {} };
}
function canon(v) { return JSON.stringify(v, function (k, x) { if (x && typeof x === 'object' && !Array.isArray(x)) { var o = {}; Object.keys(x).sort().forEach(function (q) { o[q] = x[q]; }); return o; } return x; }); }

/* ---------- tarik dari cloud ---------- */
function fetchAll() {
  var cols = 'id,client_id,name,favorite,created_at,updated_at,data';
  return Promise.all([sb().from('cv_documents').select(cols), sb().from('cover_letters').select(cols)]).then(function (r) {
    if (r[0].error) throw r[0].error; if (r[1].error) throw r[1].error;
    return r[0].data.map(function (x) { return { t: 'cv', r: x }; }).concat(r[1].data.map(function (x) { return { t: 'surat', r: x }; }));
  });
}
function reconcile(remote) {
  var lib = S.all().slice(), changed = false, seen = {};
  remote.forEach(function (x) {
    var r = x.r, lid = r.client_id || r.id, rts = Date.parse(r.updated_at), m = st.map[lid], i = lib.findIndex(function (e) { return e.id === lid; });
    seen[lid] = 1;
    if (i < 0) { if (!m) { lib.push(fromRow(r, x.t)); st.map[lid] = { c: r.id, t: x.t, f: fp(fromRow(r, x.t)), r: rts }; changed = true; } return; }
    var e = lib[i];
    if (m && m.r === rts) { m.c = r.id; return; }                         // cloud tidak berubah
    var localChanged = m ? fp(e) !== m.f : true;
    if (!m) { m = st.map[lid] = { c: r.id, t: x.t, f: '', r: 0 }; }
    var takeRemote = !localChanged || rts > e.updated;
    if (takeRemote && !(S.inEditor() && S.curId() === lid)) { lib[i] = fromRow(r, x.t); m.f = fp(lib[i]); m.r = rts; m.c = r.id; changed = true; }
    else { m.c = r.id; }                                                  // versi lokal lebih baru: akan didorong
  });
  // dihapus dari perangkat lain
  Object.keys(st.map).forEach(function (lid) {
    if (seen[lid]) return; var i = lib.findIndex(function (e) { return e.id === lid; }), m = st.map[lid];
    if (i >= 0 && fp(lib[i]) === m.f) { lib.splice(i, 1); delete st.map[lid]; changed = true; }
    else if (i >= 0) { delete st.map[lid]; }                              // diedit lokal: unggah ulang
    else delete st.map[lid];
  });
  if (changed) S.set(lib);
  save();
}

/* ---------- dorong ke cloud ---------- */
function push(only) {
  var uid = auth.user() && auth.user().id; if (!uid) return Promise.resolve();
  var lib = S.all(), jobs = [], ids = {};
  lib.forEach(function (e) { ids[e.id] = 1; });
  lib.forEach(function (e) {
    if (st.skip[e.id] || (only && !only[e.id])) return; var m = st.map[e.id];
    if (m && m.f === fp(e)) return;
    var f = fp(e), tb = table(e);
    jobs.push(sb().from(tb).upsert(toRow(e, uid), { onConflict: 'user_id,client_id' }).select('id,updated_at').single().then(function (r) {
      if (r.error) throw r.error;
      st.map[e.id] = { c: r.data.id, t: e.type, f: f, r: Date.parse(r.data.updated_at) };
    }));
  });
  if (!only) Object.keys(st.map).forEach(function (lid) {
    if (ids[lid]) return; var m = st.map[lid];
    jobs.push(sb().from(m.t === 'surat' ? 'cover_letters' : 'cv_documents').delete().eq('id', m.c).then(function (r) { if (r.error) throw r.error; delete st.map[lid]; }));
  });
  return Promise.all(jobs).then(save);
}
function run() {
  if (!ready) return Promise.resolve();
  if (running) { again = true; return Promise.resolve(); }
  running = true; setStatus('busy');
  return push().then(function () { setStatus('ok'); }, function (e) { console.error('sync', e && e.message); setStatus('err'); clearTimeout(timer); timer = setTimeout(run, 15000); if (e && /larger|size|too big|2097152/i.test(e.message || '')) A.toast('Ada dokumen terlalu besar untuk cloud. Perkecil foto.'); })
    .then(function () { running = false; if (again) { again = false; run(); } });
}
S.changed = function () { if (!ready) return; clearTimeout(timer); timer = setTimeout(run, 1500); };
cloud.flush = function () { clearTimeout(timer); return run().then(function () { return new Promise(function (ok) { var t = setInterval(function () { if (!running) { clearInterval(t); ok(); } }, 80); }); }); };
cloud.unsynced = function () { return S.all().filter(function (e) { var m = st.map[e.id]; return !m || m.f !== fp(e); }); };

/* ---------- migrasi dokumen lokal (dengan persetujuan + verifikasi) ---------- */
function migrate(items) {
  var uid = auth.user().id, only = {}; items.forEach(function (e) { only[e.id] = 1; });
  setStatus('busy');
  return push(only).then(function () { return fetchAll(); }).then(function (remote) {
    var byCid = {}; remote.forEach(function (x) { byCid[x.r.client_id || x.r.id] = x.r; });
    var okN = 0, bad = [];
    items.forEach(function (e) { var r = byCid[e.id]; if (r && canon(r.data) === canon(e.data || {}) && r.name === String(e.name).slice(0, 200)) okN++; else bad.push(e.name); });
    if (bad.length) throw new Error('verify:' + bad.length);
    return okN;
  });
}
function offerMigration(cands) {
  return new Promise(function (done) {
    var m = LM.$('#dlg'), n = cands.length;
    m.innerHTML = '<div class="mc" role="dialog" aria-modal="true" aria-label="Migrasi dokumen"><h3>Pindahkan ' + n + ' dokumen ke akun Anda?</h3>' +
      '<p>Kami menemukan ' + n + ' dokumen yang tersimpan di browser ini (dibuat sebelum Anda masuk). Dokumen akan diunggah ke akun Anda dan diverifikasi. <b>Salinan di browser ini tidak dihapus.</b></p>' +
      '<div class="btns" style="margin-top:18px;justify-content:flex-end"><button class="btn" id="mgNo">Nanti saja</button><button class="btn pri" id="mgYes">Unggah ke akun</button></div></div>';
    m.classList.add('on'); LM.$('#mgYes').focus();
    LM.$('#mgNo').onclick = function () { m.classList.remove('on'); cands.forEach(function (e) { st.skip[e.id] = 1; }); save(); done(); };
    LM.$('#mgYes').onclick = function () {
      var b = this; b.disabled = true; b.textContent = 'Mengunggah\u2026';
      migrate(cands).then(function (k) { m.classList.remove('on'); A.toast(k + ' dokumen berhasil dimigrasikan dan diverifikasi.'); auth.log('local_migration', { count: k }); }, function (e) {
        m.classList.remove('on'); cands.forEach(function (x) { st.skip[x.id] = 1; }); save();
        A.toast('Migrasi belum berhasil diverifikasi. Dokumen lokal Anda aman dan tidak diubah.'); console.error(e && e.message);
      }).then(done);
    };
  });
}

/* ---------- siklus login ---------- */
function park(uid) { wr(KPARK + uid, { lib: S.all(), st: st }); }
function start() {
  var u = auth.user(); if (!u) return;
  ready = false; setStatus('busy');
  // cache milik akun lain? simpan terpisah, jangan tampilkan
  if (st.owner && st.owner !== u.id) { park(st.owner); S.set([]); st = { owner: null, map: {}, skip: {} }; }
  var parked = rd(KPARK + u.id, null);
  if (parked && !S.all().length) { st = parked.st || st; S.set(parked.lib || []); try { localStorage.removeItem(KPARK + u.id); } catch (e) {} }
  var legacy = !st.owner; st.owner = u.id; save();
  return fetchAll().then(function (remote) {
    reconcile(remote);
    var known = {}; remote.forEach(function (x) { known[x.r.client_id || x.r.id] = 1; });
    var cands = S.all().filter(function (e) { return !st.map[e.id] && !known[e.id] && !st.skip[e.id]; });
    return (legacy && cands.length ? offerMigration(cands) : Promise.resolve()).then(function () { ready = true; lastPull = Date.now(); return run(); });
  }).catch(function (e) { console.error('pull', e && e.message); setStatus('err'); A.toast('Tidak bisa memuat dokumen dari cloud. Mode offline, data lokal tetap aman.'); ready = true; });
}
auth.onChange(function (ev) { if (ev === 'in') start(); });
auth.ready.then(function () { if (auth.user()) start(); });
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState !== 'visible' || !ready || Date.now() - lastPull < 60000) return;
  lastPull = Date.now(); fetchAll().then(function (r) { reconcile(r); return run(); }).catch(function () {});
});

/* ---------- keluar & hapus akun ---------- */
function wipeLocal() { KEYS.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} }); }
function finish() { location.hash = '#/login'; location.reload(); }
LM.logout = function () {
  A.toast('Menyimpan\u2026');
  (ready ? cloud.flush() : Promise.resolve()).then(function () {
    var left = cloud.unsynced(), uid = auth.user() && auth.user().id;
    var go = function () { if (left.length && uid) park(uid); auth.signOut().catch(function () {}).then(function () { wipeLocal(); if (left.length && uid) park(uid); finish(); }); };
    if (!left.length) return go();
    LM.ask({ title: 'Ada dokumen belum tersinkron', msg: left.length + ' dokumen belum tersimpan di cloud. Salinannya akan tetap di browser ini dan dipulihkan saat Anda masuk lagi dengan akun ini. Tetap keluar?', ok: 'Keluar' }, go);
  });
};
LM.confirmDelete = function () {
  LM.ask({ title: 'Hapus akun permanen', msg: 'Semua dokumen, profil, dan data lamaran Anda dihapus dari server dan tidak bisa dikembalikan. Ketik <b>HAPUS</b> untuk melanjutkan.', input: '', ok: 'Hapus akun', danger: true }, function (v) {
    if (String(v).trim() !== 'HAPUS') { A.toast('Konfirmasi tidak cocok. Akun tidak dihapus.'); return; }
    auth.deleteAccount().then(function () { wipeLocal(); try { localStorage.removeItem(KPARK + (st.owner || '')); } catch (e) {} location.hash = '#/'; location.reload(); }, function (e) { A.toast(auth.friendly(e)); });
  });
};
})();
document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#dsOut')) LM.logout(); });
