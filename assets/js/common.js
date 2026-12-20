/* Utilitas bersama landing + dashboard: helper DOM, tema, penyimpanan, thumbnail dokumen. */
(function () {
'use strict';
var A = window.__app;
var LM = window.LM = {};

LM.$ = function (s, r) { return (r || document).querySelector(s); };
LM.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
LM.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
LM.clone = function (o) { return JSON.parse(JSON.stringify(o)); };
LM.rd = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
LM.wr = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
LM.reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
LM.ico = function (n, c) { return '<svg class="i ' + (c || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };

/* ---------- tema (terang / gelap / sistem) ---------- */
var root = document.documentElement, KT = 'cvlb-theme';
LM.theme = {
  mode: function () { var t = root.dataset.theme; return t === 'dark' || t === 'light' ? t : 'system'; },
  isDark: function () { var t = root.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; },
  set: function (m) {
    if (m === 'system') { delete root.dataset.theme; try { localStorage.removeItem(KT); } catch (e) {} }
    else { root.dataset.theme = m; try { localStorage.setItem(KT, m); } catch (e) {} }
    LM.theme.sync();
  },
  toggle: function () { LM.theme.set(LM.theme.isDark() ? 'light' : 'dark'); },
  sync: function () {
    var d = LM.theme.isDark();
    LM.$$('[data-theme-toggle]').forEach(function (b) { b.setAttribute('aria-pressed', d); });
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = d ? '#080F1F' : '#071B49';
    LM.$$('#setTheme button').forEach(function (b) { b.classList.toggle('on', b.dataset.m === LM.theme.mode()); });
  }
};
document.addEventListener('click', function (e) { var b = e.target.closest('[data-theme-toggle]'); if (b) LM.theme.toggle(); });
matchMedia('(prefers-color-scheme:dark)').addEventListener && matchMedia('(prefers-color-scheme:dark)').addEventListener('change', function () { LM.theme.sync(); });
LM.theme.sync();

/* ---------- thumbnail dokumen (render asli dari editor, diskalakan) ---------- */
LM.SW = ['#0875F9', '#071B49', '#14B8A6', '#F59E0B', '#EF4444', '#22C55E'];
LM.sampleFor = function (kind, key, color) {
  var d = A.sample();
  if (kind === 'cv') { d.doc = 'cv'; d.cv.tpl = key; if (color) d.cv.color = color; }
  else { d.doc = 'surat'; d.tpl = key; }
  return d;
};
LM.pageHTML = function (d) {
  try {
    var p = A.preview(d);
    return '<div class="page' + (p.cv ? ' cvp' : '') + (p.kr ? ' cvk' : '') + '" aria-hidden="true">' + p.html + '</div>';
  } catch (e) { return ''; }
};
LM.thumb = function (d) { return '<div class="th">' + LM.pageHTML(d) + '</div>'; };
var ro = window.ResizeObserver ? new ResizeObserver(function (es) { es.forEach(function (x) { fit(x.target); }); }) : null;
function fit(el) {
  var w = el.clientWidth; if (!w) return;
  el.style.setProperty('--k', (w / 794).toFixed(4)); el.classList.add('ready');
}
LM.fitThumbs = function (rootEl) {
  LM.$$('.th,.sheet,.pap', rootEl || document).forEach(function (el) { fit(el); if (ro) ro.observe(el); });
};

/* ---------- animasi angka ---------- */
LM.count = function (rootEl) {
  LM.$$('[data-count]', rootEl).forEach(function (el) {
    var to = +el.dataset.count || 0;
    if (LM.reduced || !to) { el.textContent = to; return; }
    var t0 = performance.now(), dur = 800;
    (function step(t) { var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(to * e); if (p < 1) requestAnimationFrame(step); })(t0);
  });
};
})();
