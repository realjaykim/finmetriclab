/* FinMetric Lab — shared utilities */
(function () {
  'use strict';

  var F = window.FML || {};
  window.FML = F;

  F.num = function (v) {
    var n = Number(v);
    return isFinite(n) ? n : 0;
  };

  F.parse = function (v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (!v) return 0;
    var n = parseFloat(String(v).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : 0;
  };

  F.money = function (n, digits) {
    var d = typeof digits === 'number' ? digits : 2;
    var v = Number(n);
    if (!isFinite(v)) v = 0;
    return '$' + v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  };

  F.money0 = function (n) { return F.money(n, 0); };

  /* compact for large figures: $1.2M */
  F.compact = function (n) {
    var v = Number(n) || 0;
    var abs = Math.abs(v);
    if (abs >= 1e9) return '$' + (v / 1e9).toFixed(2).replace(/\.?0+$/, '') + 'B';
    if (abs >= 1e6) return '$' + (v / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M';
    if (abs >= 1e4) return '$' + (v / 1e3).toFixed(1).replace(/\.?0+$/, '') + 'K';
    return F.money(v, abs < 100 ? 2 : 0);
  };

  F.pct = function (n, digits) {
    var d = typeof digits === 'number' ? digits : 1;
    var v = Number(n);
    if (!isFinite(v)) v = 0;
    return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%';
  };

  F.x = function (n, digits) {
    var d = typeof digits === 'number' ? digits : 2;
    var v = Number(n);
    if (!isFinite(v) || v < 0) return '—';
    return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) + '×';
  };

  F.clamp = function (n, min, max) { return Math.min(Math.max(n, min), max); };

  F.qs = function (name) { return new URLSearchParams(window.location.search).get(name); };

  /* Recalculate on any input change (debounced) */
  F.autoCalc = function (root, fn) {
    var timer = null;
    var fire = function () { clearTimeout(timer); timer = setTimeout(fn, 50); };
    root.addEventListener('input', fire);
    root.addEventListener('change', fire);
    root.addEventListener('submit', function (e) { e.preventDefault(); fn(); });
    fn();
  };

  /* Hub directory: search + category filter */
  F.initDirectory = function () {
    var input = document.getElementById('dir-search');
    var rows = Array.prototype.slice.call(document.querySelectorAll('[data-tool]'));
    var buttons = Array.prototype.slice.call(document.querySelectorAll('.filters button[data-cat]'));
    var empty = document.getElementById('dir-empty');
    var count = document.getElementById('dir-count');
    if (!rows.length) return;

    var state = { q: '', cat: 'all' };

    function apply() {
      var shown = 0;
      rows.forEach(function (row) {
        var hay = ((row.getAttribute('data-keywords') || '') + ' ' + row.textContent).toLowerCase();
        var okQ = !state.q || hay.indexOf(state.q) !== -1;
        var okC = state.cat === 'all' || (row.getAttribute('data-cat') || '').split(' ').indexOf(state.cat) !== -1;
        var vis = okQ && okC;
        row.style.display = vis ? '' : 'none';
        if (vis) shown++;
      });
      if (empty) empty.style.display = shown ? 'none' : 'block';
      if (count) count.textContent = shown + (shown === 1 ? ' tool' : ' tools');
    }

    if (input) {
      input.addEventListener('input', function () {
        state.q = input.value.trim().toLowerCase();
        apply();
      });
      var q = F.qs('q');
      if (q) { input.value = q; state.q = q.toLowerCase(); }
    }

    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        buttons.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        state.cat = b.getAttribute('data-cat');
        apply();
      });
    });

    apply();
  };
})();
