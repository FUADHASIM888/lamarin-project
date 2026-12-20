/* Landing page: navbar, scroll halus, reveal, hero (render dokumen asli), galeri template, parallax geometri. */
(function () {
'use strict';
var A = window.__app, LM = window.LM; if (!A || !LM) return;
var $ = LM.$, $$ = LM.$$, esc = LM.esc;
var nav = $('#lpNav'), drawer = $('#lpDrawer'), burger = $('#lpBurger');

/* ---------- navbar sticky + menu mobile ---------- */
function onScroll() { nav.classList.toggle('stuck', window.scrollY > 8); }
window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
function drawerSet(on) {
  drawer.classList.toggle('on', on); drawer.setAttribute('aria-hidden', !on);
  burger.setAttribute('aria-expanded', on); burger.innerHTML = '<svg class="i"><use href="#i-' + (on ? 'close' : 'menu') + '"/></svg>';
  document.body.style.overflow = on ? 'hidden' : '';
}
burger.addEventListener('click', function () { drawerSet(!drawer.classList.contains('on')); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('on')) drawerSet(false); });
window.addEventListener('resize', function () { if (window.innerWidth > 960 && drawer.classList.contains('on')) drawerSet(false); });
window.addEventListener('hashchange', function () { if (drawer.classList.contains('on')) drawerSet(false); });

/* ---------- scroll halus ke bagian ---------- */
function scrollToId(id, smooth) {
  var el = document.getElementById(id); if (!el) return false;
  var y = id === 'home' ? 0 : el.getBoundingClientRect().top + window.scrollY - 62;
  window.scrollTo({ top: y, behavior: smooth && !LM.reduced ? 'smooth' : 'auto' }); return true;
}
document.addEventListener('click', function (e) {
  var a = e.target.closest('[data-scroll]'); if (!a || document.body.dataset.view !== 'landing') return;
  e.preventDefault(); var id = a.dataset.scroll;
  if (drawer.classList.contains('on')) drawerSet(false);
  setTimeout(function () { scrollToId(id, true); try { history.replaceState(null, '', '#' + id); } catch (x) {} }, drawer.classList.contains('on') ? 0 : 0);
});
LM.onLanding = function (a) { if (a && ['features', 'how', 'templates', 'about'].indexOf(a) > -1) setTimeout(function () { scrollToId(a, false); }, 30); };

/* ---------- menu aktif mengikuti scroll ---------- */
if ('IntersectionObserver' in window) {
  var links = $$('.lp-menu a'), secs = ['home', 'features', 'templates', 'about'].map(function (id) { return document.getElementById(id); });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (x) { if (x.isIntersecting) links.forEach(function (l) { l.classList.toggle('on', l.dataset.scroll === x.target.id); }); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(function (s) { s && io.observe(s); });
}

/* ---------- reveal saat masuk viewport ---------- */
var rv = $$('.rv');
if ('IntersectionObserver' in window && !LM.reduced) {
  var ro = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); ro.unobserve(x.target); } }); }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  rv.forEach(function (n) { ro.observe(n); });
} else rv.forEach(function (n) { n.classList.add('in'); });

/* ---------- hero: dokumen asli dirender dari editor ---------- */
function heroDocs() {
  try {
    var c = A.sample(); c.doc = 'cv'; c.cv.tpl = 'ksamping'; c.cv.color = '#0875F9';
    $('#sheetCv').innerHTML = LM.pageHTML(c);
    var l = A.sample(); l.doc = 'surat'; l.tpl = 'modern';
    $('#sheetLt').innerHTML = LM.pageHTML(l);
    LM.fitThumbs($('#lpArt'));
  } catch (e) {}
}
heroDocs();
var kc = $('[data-kpi=cv]'), ks = $('[data-kpi=surat]');
if (kc) kc.textContent = Object.keys(A.CVT).length;
if (ks) ks.textContent = Object.keys(A.TPL).length;

/* parallax lembut geometri (desktop, pointer halus) */
var art = $('#lpArt');
if (art && !LM.reduced && matchMedia('(hover:hover) and (pointer:fine)').matches) {
  var raf = 0;
  art.parentNode.addEventListener('pointermove', function (e) {
    var r = art.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { art.style.setProperty('--mx', x.toFixed(3)); art.style.setProperty('--my', y.toFixed(3)); });
  });
}

/* ---------- galeri template ---------- */
var GAL = [
  ['cv', 'ats', '', 'ATS Klasik'], ['cv', 'ksamping', '#071B49', 'Sidebar Warna'], ['surat', 'klasik', '', 'Surat Klasik'], ['cv', 'kcapsule', '#c8243f', 'Kapsul'],
  ['cv', 'biru', '', 'Modern Biru'], ['cv', 'kblok', '#d4700f', 'Blok Foto'], ['cv', 'ktimeline', '#0b5a82', 'Timeline'], ['surat', 'eksekutif', '', 'Surat Eksekutif']
];
var gf = 'all';
function gal() {
  var el = $('#lpGal'), out = '';
  GAL.forEach(function (g) {
    if (gf !== 'all' && g[0] !== gf) return;
    var key = g[0] + ':' + g[1], name = g[0] === 'cv' && A.CVT[g[1]] ? A.CVT[g[1]].n : (A.TPL[g[1]] ? A.TPL[g[1]].n : g[3]);
    out += '<a class="tc" href="#/app/templates" aria-label="Lihat template ' + esc(name) + '"><div class="pap">' + LM.pageHTML(LM.sampleFor(g[0], g[1], g[2])) + '<div class="ov"><span>Lihat template</span><svg class="i sm"><use href="#i-arrow"/></svg></div></div><div class="cap"><b>' + esc(name) + '</b><span class="badge ' + (g[0] === 'cv' ? '' : 'l') + '">' + (g[0] === 'cv' ? 'CV' : 'Surat') + '</span></div></a>';
  });
  el.innerHTML = out; LM.fitThumbs(el);
}
gal();
$('#lpFilter').addEventListener('click', function (e) {
  var b = e.target.closest('[data-f]'); if (!b) return; gf = b.dataset.f;
  $$('#lpFilter .chip').forEach(function (c) { c.classList.toggle('on', c === b); });
  gal();
});

/* ---------- splash: hilang setelah aset siap ---------- */
function hideSplash() { var s = $('#splash'); if (!s) return; s.classList.add('done'); setTimeout(function () { s.remove(); }, 800); }
var t0 = performance.now();
function ready() { var wait = Math.max(0, 650 - (performance.now() - t0)); setTimeout(hideSplash, wait); }
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(ready, ready);
setTimeout(hideSplash, 3500);
})();
