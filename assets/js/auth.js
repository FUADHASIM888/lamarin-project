/* Autentikasi Lamarin (Supabase Auth). Menyediakan window.LM.auth dan halaman login/daftar/lupa/reset.
   Catatan keamanan: penjagaan halaman di frontend hanya untuk pengalaman pengguna.
   Yang benar-benar melindungi data adalah Row Level Security di database (supabase/migrations). */
(function () {
'use strict';
var LM = window.LM, A = window.__app, cfg = window.LAMARIN_CONFIG || {};
var $ = LM.$, esc = LM.esc, ico = LM.ico;
var enabled = !!(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase && window.supabase.createClient);
var sb = null, session = null, profile = null, listeners = [];
var KO = 'cvlb-owner', KFAIL = 'cvlb-fail';

var auth = LM.auth = {
  enabled: enabled, pending: enabled, ready: null,
  user: function () { return session ? session.user : null; },
  profile: function () { return profile; },
  client: function () { return sb; },
  onChange: function (f) { listeners.push(f); },
  required: function () { return enabled; }
};
function emit(ev) { listeners.forEach(function (f) { try { f(ev, auth.user()); } catch (e) { console.error(e); } }); }
function toast(m) { if (A && A.toast) A.toast(m); }

/* ---------- pesan galat umum (tidak membocorkan detail teknis) ---------- */
function friendly(err) {
  var m = (err && (err.message || err.error_description) || '').toLowerCase(), c = err && (err.code || '');
  if (c === 'over_request_rate_limit' || c === 'over_email_send_rate_limit' || /rate limit|too many/.test(m)) return 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.';
  if (/invalid login|invalid credentials/.test(m)) return 'Email atau password salah.';
  if (/email not confirmed/.test(m)) return 'Email belum diverifikasi. Cek kotak masuk Anda atau kirim ulang email verifikasi.';
  if (/password.*(short|weak|least|characters)|weak_password/.test(m + c)) return 'Password terlalu lemah. Gunakan minimal 8 karakter dengan huruf dan angka.';
  if (/same.*password|different from the old/.test(m)) return 'Password baru harus berbeda dari yang lama.';
  if (/network|fetch|failed to/.test(m)) return 'Tidak bisa terhubung ke server. Periksa koneksi internet Anda.';
  if (/session.*missing|not authenticated|jwt/.test(m)) return 'Sesi berakhir. Silakan masuk lagi.';
  return 'Terjadi kesalahan. Coba lagi sebentar lagi.';
}
auth.friendly = friendly;

/* ---------- pembatasan percobaan login (lapisan UX; batas sebenarnya diatur di Supabase) ---------- */
function failState() { return LM.rd(KFAIL, { n: 0, until: 0 }); }
function lockLeft() { return Math.max(0, Math.ceil((failState().until - Date.now()) / 1000)); }
function noteFail() { var s = failState(); s.n++; if (s.n >= 5) s.until = Date.now() + Math.min(300, 15 * Math.pow(2, s.n - 5)) * 1000; LM.wr(KFAIL, s); }
function clearFail() { try { localStorage.removeItem(KFAIL); } catch (e) {} }

/* ---------- validasi ---------- */
var emailOk = function (v) { return /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 254; };
var pwErr = function (v) { return v.length < 8 ? 'Minimal 8 karakter.' : !/[A-Za-z]/.test(v) || !/\d/.test(v) ? 'Harus mengandung huruf dan angka.' : v.length > 72 ? 'Maksimal 72 karakter.' : ''; };
function pwScore(v) { var s = 0; if (v.length >= 8) s++; if (v.length >= 12) s++; if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++; if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) s++; return s; }

/* ---------- audit log (tabel audit_log, hanya bisa ditambah oleh pemilik) ---------- */
auth.log = function (event, meta) {
  if (!sb || !session) return Promise.resolve();
  return sb.from('audit_log').insert({ user_id: session.user.id, event: event, meta: meta || {} }).then(function () {}, function () {});
};

/* ---------- operasi akun ---------- */
var back = function () { return location.origin + location.pathname; };
auth.signIn = function (email, pw) {
  if (lockLeft()) return Promise.reject({ message: 'rate limit' });
  return sb.auth.signInWithPassword({ email: email, password: pw }).then(function (r) {
    if (r.error) { noteFail(); throw r.error; }
    clearFail(); return r.data;
  });
};
auth.signUp = function (name, email, pw) {
  return sb.auth.signUp({ email: email, password: pw, options: { data: { full_name: name }, emailRedirectTo: back() } }).then(function (r) { if (r.error) throw r.error; return r.data; });
};
auth.resend = function (email) { return sb.auth.resend({ type: 'signup', email: email, options: { emailRedirectTo: back() } }).then(function (r) { if (r.error) throw r.error; }); };
auth.forgot = function (email) { return sb.auth.resetPasswordForEmail(email, { redirectTo: back() }).then(function (r) { if (r.error) throw r.error; }); };
auth.updatePassword = function (pw) { return sb.auth.updateUser({ password: pw }).then(function (r) { if (r.error) throw r.error; return auth.log('password_changed'); }); };
auth.signOut = function () { return auth.log('logout').then(function () { return sb.auth.signOut(); }); };
auth.loadProfile = function () {
  if (!session) return Promise.resolve(null);
  return sb.from('profiles').select('full_name,headline,phone').eq('id', session.user.id).maybeSingle().then(function (r) {
    profile = r.data || { full_name: (session.user.user_metadata || {}).full_name || '', headline: '', phone: '' };
    try { if (profile.full_name) localStorage.setItem('cvlb-user', profile.full_name.split(' ')[0].slice(0, 30)); } catch (e) {}
    return profile;
  });
};
auth.updateProfile = function (p) {
  var row = { id: session.user.id, full_name: p.full_name.slice(0, 120), headline: p.headline.slice(0, 160), phone: p.phone.slice(0, 40) };
  return sb.from('profiles').upsert(row).then(function (r) {
    if (r.error) throw r.error;
    profile = { full_name: row.full_name, headline: row.headline, phone: row.phone };
    try { localStorage.setItem('cvlb-user', row.full_name.split(' ')[0].slice(0, 30)); } catch (e) {}
    return sb.auth.updateUser({ data: { full_name: row.full_name } });
  });
};
auth.deleteAccount = function () {
  return sb.rpc('delete_my_account').then(function (r) {
    if (r.error) throw r.error;
    return sb.auth.signOut({ scope: 'local' }).catch(function () {});
  });
};

/* ---------- tampilan ---------- */
function field(id, label, type, o) {
  o = o || {};
  return '<div class="au-f"><label for="' + id + '">' + label + '</label><div class="au-in"><input id="' + id + '" name="' + id + '" type="' + type + '" autocomplete="' + (o.ac || 'off') + '" ' + (o.ph ? 'placeholder="' + o.ph + '" ' : '') + (o.max ? 'maxlength="' + o.max + '" ' : '') + 'required aria-describedby="' + id + 'E">' +
    (type === 'password' ? '<button type="button" class="au-eye" data-eye="' + id + '" aria-label="Tampilkan password" aria-pressed="false">' + ico('eye') + '</button>' : '') + '</div>' +
    (o.meter ? '<div class="au-meter" id="' + id + 'M" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' : '') + '<p class="au-e" id="' + id + 'E" role="alert"></p></div>';
}
var VIEWS = {
  login: { t: 'Masuk', h: 'Selamat datang kembali.', p: 'Masuk untuk membuka CV, surat lamaran, dan lamaran kerja Anda.',
    body: function () { return field('aEmail', 'Email', 'email', { ac: 'email', ph: 'nama@email.com', max: 254 }) + field('aPw', 'Password', 'password', { ac: 'current-password', max: 72 }) +
      '<div class="au-row"><a href="#/forgot">Lupa password?</a></div><div class="au-top" id="aMsg" role="alert" hidden></div><button class="btn pri lg au-go" type="submit">Masuk</button>' +
      '<p class="au-sw">Belum punya akun? <a href="#/register">Daftar gratis</a></p>'; } },
  register: { t: 'Daftar', h: 'Mulai bangun karier Anda.', p: 'Satu akun untuk semua dokumen lamaran, tersimpan aman di cloud.',
    body: function () { return field('aName', 'Nama lengkap', 'text', { ac: 'name', ph: 'Nama Anda', max: 120 }) + field('aEmail', 'Email', 'email', { ac: 'email', ph: 'nama@email.com', max: 254 }) + field('aPw', 'Password', 'password', { ac: 'new-password', max: 72, meter: 1 }) + field('aPw2', 'Ulangi password', 'password', { ac: 'new-password', max: 72 }) +
      '<div class="au-top" id="aMsg" role="alert" hidden></div><button class="btn pri lg au-go" type="submit">Buat akun</button><p class="au-sw">Sudah punya akun? <a href="#/login">Masuk</a></p>'; } },
  forgot: { t: 'Lupa password', h: 'Atur ulang password.', p: 'Masukkan email akun Anda. Kami kirim tautan untuk membuat password baru.',
    body: function () { return field('aEmail', 'Email', 'email', { ac: 'email', ph: 'nama@email.com', max: 254 }) + '<div class="au-top" id="aMsg" role="alert" hidden></div><button class="btn pri lg au-go" type="submit">Kirim tautan reset</button><p class="au-sw"><a href="#/login">Kembali ke halaman masuk</a></p>'; } },
  reset: { t: 'Password baru', h: 'Buat password baru.', p: 'Pilih password yang kuat dan belum pernah Anda pakai di tempat lain.',
    body: function () { return field('aPw', 'Password baru', 'password', { ac: 'new-password', max: 72, meter: 1 }) + field('aPw2', 'Ulangi password baru', 'password', { ac: 'new-password', max: 72 }) + '<div class="au-top" id="aMsg" role="alert" hidden></div><button class="btn pri lg au-go" type="submit">Simpan password</button>'; } }
};
var cur = 'login', pendingMail = '';
function setMsg(t, kind) { var m = $('#aMsg'); if (!m) return; m.hidden = !t; m.textContent = t || ''; m.className = 'au-top' + (kind ? ' ' + kind : ''); }
function setErr(id, t) { var i = $('#' + id), e = $('#' + id + 'E'); if (!i) return; i.setAttribute('aria-invalid', t ? 'true' : 'false'); e.textContent = t || ''; }
function busy(on) { var b = $('#auth .au-go'); if (!b) return; b.disabled = on; b.classList.toggle('busy', on); }

auth.render = function (mode) {
  cur = VIEWS[mode] ? mode : 'login'; var v = VIEWS[cur], root = $('#auth');
  if (!enabled) {
    root.innerHTML = shell('Mode lokal', 'Akun belum diaktifkan.', 'Lamarin berjalan tanpa akun, dan dokumen disimpan hanya di browser ini.',
      '<div class="au-top warn">Supabase belum dikonfigurasi. Isi <code>assets/js/config.js</code> lalu muat ulang halaman. Panduannya ada di <code>docs/SETUP.md</code>.</div><a class="btn pri lg au-go" href="#/app">Lanjut tanpa akun</a>');
    return;
  }
  root.innerHTML = shell(v.t, v.h, v.p, '<form id="aForm" novalidate>' + v.body() + '</form>');
  var f = $('#aForm'); f.addEventListener('submit', submit);
  var pw = $('#aPw'); if (pw && $('#aPwM')) pw.addEventListener('input', function () { var s = pwScore(pw.value); $('#aPwM').dataset.s = pw.value ? Math.max(1, s) : 0; });
  var first = $('#aName') || $('#aEmail') || $('#aPw'); if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 80);
  if (cur === 'login' && lockLeft()) setMsg('Terlalu banyak percobaan gagal. Coba lagi dalam ' + lockLeft() + ' detik.', 'bad');
};
function shell(t, h, p, inner) {
  return '<div class="au-art" aria-hidden="true"><a class="au-logo" href="#/"><img class="lm-logo-img" src="assets/img/logo-mark.png" width="34" height="34" alt=""><b>LAMARIN</b></a><div class="au-big">YOUR<br>CAREER.<br><span>YOUR<br>NEXT<br>MOVE.</span></div><i class="au-sq"></i></div>' +
    '<main class="au-main"><div class="au-card"><a class="au-home" href="#/">' + ico('arrow') + 'Beranda</a><button type="button" class="ibtn au-theme" data-theme-toggle aria-label="Ganti mode gelap atau terang"><svg class="i m"><use href="#i-moon"/></svg><svg class="i s"><use href="#i-sun"/></svg></button>' +
    '<div class="au-tag">' + esc(t) + '</div><h1>' + esc(h) + '</h1><p class="au-lead">' + esc(p) + '</p>' + inner + '</div></main>';
}
function verifyScreen(email) {
  pendingMail = email;
  $('#auth').innerHTML = shell('Verifikasi email', 'Cek kotak masuk Anda.', 'Kami mengirim tautan verifikasi ke ' + email + '. Klik tautan itu, lalu masuk. Cek juga folder spam.',
    '<div class="au-top" id="aMsg" role="status" hidden></div><div class="au-actions"><button class="btn lg" type="button" id="aResend">Kirim ulang email</button><a class="btn pri lg" href="#/login">Ke halaman masuk</a></div>');
  $('#aResend').onclick = function () { var b = this; b.disabled = true; auth.resend(pendingMail).then(function () { setMsg('Email verifikasi dikirim ulang.', 'ok'); setTimeout(function () { b.disabled = false; }, 30000); }, function (e) { setMsg(friendly(e), 'bad'); b.disabled = false; }); };
}
function submit(e) {
  e.preventDefault(); setMsg('');
  var g = function (id) { var el = $('#' + id); return el ? el.value : ''; };
  var email = g('aEmail').trim().toLowerCase(), pw = g('aPw'), bad = false;
  ['aName', 'aEmail', 'aPw', 'aPw2'].forEach(function (i) { setErr(i, ''); });
  if ($('#aEmail') && !emailOk(email)) { setErr('aEmail', 'Masukkan alamat email yang valid.'); bad = true; }
  if (cur === 'register' || cur === 'reset') {
    var pe = pwErr(pw); if (pe) { setErr('aPw', pe); bad = true; }
    if (g('aPw2') !== pw) { setErr('aPw2', 'Password tidak sama.'); bad = true; }
  }
  if (cur === 'login' && !pw) { setErr('aPw', 'Password wajib diisi.'); bad = true; }
  if (cur === 'register' && g('aName').trim().length < 2) { setErr('aName', 'Nama minimal 2 karakter.'); bad = true; }
  if (bad) { var x = $('#auth [aria-invalid=true]'); if (x) x.focus(); return; }
  if (cur === 'login' && lockLeft()) { setMsg('Terlalu banyak percobaan gagal. Coba lagi dalam ' + lockLeft() + ' detik.', 'bad'); return; }
  busy(true);
  var done = function () { busy(false); };
  if (cur === 'login') auth.signIn(email, pw).then(function () { toast('Berhasil masuk'); }, function (er) { done(); setMsg(lockLeft() ? 'Terlalu banyak percobaan gagal. Coba lagi dalam ' + lockLeft() + ' detik.' : friendly(er), 'bad'); $('#aPw').value = ''; if (/belum diverifikasi/.test(friendly(er))) { pendingMail = email; } });
  else if (cur === 'register') auth.signUp(g('aName').trim(), email, pw).then(function (d) { done(); if (d.session) { toast('Akun dibuat'); } else verifyScreen(email); }, function (er) { done(); setMsg(friendly(er), 'bad'); });
  else if (cur === 'forgot') auth.forgot(email).then(function () { done(); setMsg('Jika email terdaftar, tautan reset sudah dikirim. Cek kotak masuk Anda.', 'ok'); }, function (er) { done(); setMsg(friendly(er), 'bad'); });
  else if (cur === 'reset') auth.updatePassword(pw).then(function () { toast('Password diperbarui'); LM.go('#/app'); }, function (er) { done(); setMsg(friendly(er), 'bad'); });
}
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-eye]'); if (!b) return;
  var i = $('#' + b.dataset.eye), on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Sembunyikan password' : 'Tampilkan password');
});

/* ---------- kartu akun di Settings ---------- */
auth.mountAccount = function (box) {
  if (!box) return;
  if (!enabled) { box.innerHTML = '<div class="set-c"><h3>Akun</h3><p>Mode lokal: akun belum diaktifkan. Isi <code>assets/js/config.js</code> untuk memakai login dan penyimpanan cloud.</p></div>'; return; }
  var u = auth.user(); if (!u) return; var p = profile || { full_name: '', headline: '', phone: '' };
  box.innerHTML =
    '<div class="set-c"><h3>Akun</h3><p>Masuk sebagai <b>' + esc(u.email) + '</b>' + (u.email_confirmed_at ? ' \u00b7 email terverifikasi' : ' \u00b7 belum diverifikasi') + '.</p>' +
    '<form id="acForm" class="ac-form" novalidate><label for="acName">Nama lengkap</label><input id="acName" class="dlg-in" maxlength="120" value="' + esc(p.full_name) + '" autocomplete="name">' +
    '<label for="acHead">Headline profesional</label><input id="acHead" class="dlg-in" maxlength="160" value="' + esc(p.headline) + '" placeholder="mis. Frontend Developer">' +
    '<label for="acPhone">Telepon</label><input id="acPhone" class="dlg-in" maxlength="40" value="' + esc(p.phone) + '" autocomplete="tel">' +
    '<div class="btns"><button class="btn pri" type="submit">Simpan profil</button><button type="button" class="btn" id="acOut">Keluar</button></div></form></div>' +
    '<div class="set-c"><h3>Ganti password</h3><form id="acPw" class="ac-form" novalidate><label for="acP1">Password baru</label><input id="acP1" type="password" class="dlg-in" maxlength="72" autocomplete="new-password"><label for="acP2">Ulangi password baru</label><input id="acP2" type="password" class="dlg-in" maxlength="72" autocomplete="new-password"><p class="au-e" id="acPE" role="alert"></p><div class="btns"><button class="btn" type="submit">Perbarui password</button></div></form></div>' +
    '<div class="set-c danger"><h3>Hapus akun</h3><p>Menghapus akun beserta seluruh dokumen, profil, dan data lamaran Anda secara permanen di server. Tindakan ini tidak bisa dibatalkan. Ekspor cadangan dulu bila perlu.</p><div class="btns"><button type="button" class="btn danger" id="acDel">Hapus akun saya</button></div></div>';
  $('#acForm').onsubmit = function (e) { e.preventDefault(); var b = $('button[type=submit]', this); b.disabled = true;
    auth.updateProfile({ full_name: $('#acName').value.trim(), headline: $('#acHead').value.trim(), phone: $('#acPhone').value.trim() }).then(function () { toast('Profil disimpan'); fillUser(); }, function (er) { toast(friendly(er)); }).then(function () { b.disabled = false; }); };
  $('#acPw').onsubmit = function (e) { e.preventDefault(); var a = $('#acP1').value, b2 = $('#acP2').value, er = pwErr(a) || (a !== b2 ? 'Password tidak sama.' : ''); $('#acPE').textContent = er; if (er) return;
    auth.updatePassword(a).then(function () { toast('Password diperbarui'); $('#acP1').value = $('#acP2').value = ''; }, function (x) { $('#acPE').textContent = friendly(x); }); };
  $('#acOut').onclick = function () { LM.logout(); };
  $('#acDel').onclick = function () { LM.confirmDelete(); };
};

/* ---------- chip pengguna di sidebar ---------- */
function fillUser() {
  var u = auth.user(), c = $('#dsUser'); if (!c) return; c.hidden = !u;
  if (!u) return; var n = (profile && profile.full_name) || (u.user_metadata && u.user_metadata.full_name) || u.email.split('@')[0];
  $('#dsUserN').textContent = n; $('#dsUserE').textContent = u.email; $('#dsUserI').textContent = (n[0] || '?').toUpperCase();
  LM.$$('[data-auth=in]').forEach(function (x) { x.hidden = false; }); LM.$$('[data-auth=out]').forEach(function (x) { x.hidden = true; });
}
function fillOut() { LM.$$('[data-auth=in]').forEach(function (x) { x.hidden = !auth.user(); }); LM.$$('[data-auth=out]').forEach(function (x) { x.hidden = !!auth.user(); }); var c = $('#dsUser'); if (c) c.hidden = !auth.user(); }
auth.fillUser = fillUser;

/* ---------- inisialisasi ---------- */
if (!enabled) { auth.pending = false; auth.ready = Promise.resolve(); fillOut(); return; }
sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
var q = new URLSearchParams(location.search), urlErr = q.get('error_description') || q.get('error');
auth.ready = sb.auth.getSession().then(function (r) { session = r.data.session; return session ? auth.loadProfile() : null; }).catch(function () {}).then(function () {
  auth.pending = false; fillOut(); if (session) fillUser();
  if (urlErr) { toast('Tautan tidak valid atau kedaluwarsa. Silakan coba lagi.'); }
  if (q.has('code') || urlErr) history.replaceState(null, '', location.pathname + (session ? '#/app' : '#/login'));
});
sb.auth.onAuthStateChange(function (ev, s) {
  var was = session; session = s;
  // jangan panggil Supabase langsung di dalam callback ini (hindari deadlock); tunda
  setTimeout(function () {
    if (ev === 'PASSWORD_RECOVERY') { LM.go('#/reset'); return; }
    if (ev === 'SIGNED_IN' && !was && s) { auth.loadProfile().then(function () { fillUser(); auth.log('login'); emit('in'); if (/^#\/(login|register|forgot|verify)?$/.test(location.hash) || !location.hash) LM.go('#/app'); }); }
    else if (ev === 'SIGNED_OUT') { profile = null; fillOut(); emit('out'); if (/^#\/(app|editor)/.test(location.hash)) LM.go('#/login'); }
    else if (ev === 'TOKEN_REFRESHED') { /* sesi diperbarui otomatis */ }
  }, 0);
});
})();
