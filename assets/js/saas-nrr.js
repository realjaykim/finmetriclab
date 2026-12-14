/* SaaS net revenue retention simulator */
(function () {
  'use strict';
  var F = window.FML;

  var form = document.getElementById('nrr-form');
  if (!form) return;

  var METER_MAX = 150; /* meter scale: 0–150% NRR */

  var el = {
    start: document.getElementById('start'),
    expansion: document.getElementById('expansion'),
    contraction: document.getElementById('contraction'),
    churn: document.getElementById('churn')
  };

  var out = {
    nrr: document.getElementById('r-nrr'),
    nrrSub: document.getElementById('r-nrr-sub'),
    flag: document.getElementById('r-flag'),
    grr: document.getElementById('r-grr'),
    end: document.getElementById('r-end'),
    endSub: document.getElementById('r-end-sub'),
    change: document.getElementById('r-change'),
    changeSub: document.getElementById('r-change-sub'),
    gap: document.getElementById('r-gap'),
    meterVal: document.getElementById('r-meter-val'),
    meterFill: document.getElementById('r-meter-fill'),
    bars: document.getElementById('r-bars'),
    dStart: document.getElementById('d-start'),
    dExpansion: document.getElementById('d-expansion'),
    dContraction: document.getElementById('d-contraction'),
    dChurn: document.getElementById('d-churn'),
    dEnd: document.getElementById('d-end'),
    dNrr: document.getElementById('d-nrr'),
    dGrr: document.getElementById('d-grr'),
    dMonthly: document.getElementById('d-monthly'),
    warn: document.getElementById('r-warn')
  };

  function signed(n) {
    var v = Number(n) || 0;
    return (v < 0 ? '\u2212' : '') + F.compact(Math.abs(v));
  }

  function compute() {
    var start = F.parse(el.start.value);
    var expansion = F.parse(el.expansion.value);
    var contraction = F.parse(el.contraction.value);
    var churn = F.parse(el.churn.value);

    var end = start + expansion - contraction - churn;
    var nrr = start > 0 ? (end / start) * 100 : NaN;
    var grr = start > 0 ? ((start - contraction - churn) / start) * 100 : NaN;
    var change = expansion - contraction - churn;
    var losses = contraction + churn;
    var gap = Math.max(0, losses - expansion);
    var monthly = start > 0 && end > 0 ? (Math.pow(end / start, 1 / 12) - 1) * 100 : NaN;

    return {
      start: start, expansion: expansion, contraction: contraction, churn: churn,
      end: end, nrr: nrr, grr: grr, change: change, losses: losses, gap: gap, monthly: monthly
    };
  }

  function render(d) {
    if (!d) return;

    var invalid = !isFinite(d.nrr);
    if (invalid) {
      out.nrr.innerHTML = '—';
      out.nrrSub.textContent = 'Enter starting ARR above zero';
      out.flag.className = 'flag warn';
      out.flag.textContent = 'Input needed';
    } else {
      out.nrr.innerHTML = F.pct(d.nrr, 1);
      out.nrrSub.textContent = F.compact(d.start) + ' → ' + F.compact(d.end) + ', new customers excluded';

      var flag;
      if (d.nrr >= 120) flag = { cls: 'good', text: 'Strong — the base is compounding on its own' };
      else if (d.nrr >= 100) flag = { cls: 'good', text: 'Net positive — expansion outweighs losses' };
      else if (d.nrr >= 90) flag = { cls: 'warn', text: 'Leaking — new sales must replace lost revenue' };
      else flag = { cls: 'bad', text: 'Contracting fast — the base shrinks faster than expansion' };
      out.flag.className = 'flag ' + flag.cls;
      out.flag.textContent = flag.text;

      var fillPct = Math.max(0, Math.min(100, (d.nrr / METER_MAX) * 100));
      out.meterFill.style.width = fillPct + '%';
      out.meterFill.className = 'fill ' + (d.nrr >= 100 ? 'brand' : d.nrr >= 90 ? 'warn' : 'bad');
      out.meterVal.textContent = F.pct(d.nrr, 1);
    }

    out.grr.innerHTML = isFinite(d.grr) ? F.pct(d.grr, 1) : '—';
    out.end.innerHTML = F.compact(d.end);
    out.endSub.textContent = isFinite(d.nrr) ? (d.end >= d.start ? 'up ' : 'down ') + F.compact(Math.abs(d.end - d.start)) + ' on the cohort' : '12 months later';
    out.change.innerHTML = signed(d.change);
    out.changeSub.textContent = signed(d.expansion) + ' expansion − ' + F.compact(d.losses) + ' lost';
    out.gap.innerHTML = d.gap > 0 ? F.compact(d.gap) : '$0';
    out.gap.title = 'New ARR required to keep total ARR flat for this cohort';

    var parts = [
      { label: 'Start', v: d.start, cls: 'on' },
      { label: 'Expansion', v: d.expansion, cls: 'good' },
      { label: 'Contraction', v: d.contraction, cls: 'mid' },
      { label: 'Churn', v: d.churn, cls: 'mid' },
      { label: 'Ending', v: Math.max(0, d.end), cls: 'on' }
    ].filter(function (p) { return p.v > 0; });

    if (parts.length) {
      var max = Math.max.apply(null, parts.map(function (p) { return p.v; }));
      out.bars.innerHTML = parts.map(function (p) {
        var h = Math.max(8, Math.round((p.v / max) * 92));
        return '<div class="bar ' + p.cls + '"><i style="height:' + h + 'px"></i><span>' + p.label +
          '<br>' + F.compact(p.v) + '</span></div>';
      }).join('');
    } else {
      out.bars.innerHTML = '<div style="align-self:center;margin:auto;color:var(--muted-2);font-size:.82rem">Enter cohort ARR to see the movement</div>';
    }

    out.dStart.textContent = F.money(d.start, 0);
    out.dExpansion.textContent = '+' + F.money(d.expansion, 0);
    out.dContraction.textContent = '−' + F.money(d.contraction, 0);
    out.dChurn.textContent = '−' + F.money(d.churn, 0);
    out.dEnd.textContent = F.money(d.end, 0);
    out.dNrr.textContent = isFinite(d.nrr) ? F.pct(d.nrr, 2) : '—';
    out.dGrr.textContent = isFinite(d.grr) ? F.pct(d.grr, 2) : '—';
    out.dMonthly.textContent = isFinite(d.monthly) ? F.pct(d.monthly, 2) + ' / mo' : '—';

    var msgs = [];
    if (d.start <= 0) msgs.push('Starting ARR must be above zero to compute a retention rate.');
    if (d.losses > d.start) msgs.push('Contraction plus churn exceeds starting ARR. Check whether the figures are annual and belong to the same cohort.');
    if (d.churn < 0 || d.contraction < 0 || d.expansion < 0) msgs.push('Enter amounts as positive numbers; the calculator subtracts contraction and churn itself.');
    if (isFinite(d.grr) && d.grr < 80) msgs.push('GRR of ' + F.pct(d.grr, 1) + ' means more than a fifth of the base’s revenue leaves each year. Expansion can mask this for a while, but the base is shrinking.');
    if (isFinite(d.nrr) && d.nrr > 150) msgs.push('NRR above 150% usually reflects a very small cohort or a single large usage event. Check the base size before using it as a company metric.');

    if (msgs.length) {
      out.warn.hidden = false;
      out.warn.innerHTML = '<span aria-hidden="true">!</span><span>' + msgs.join('<br>') + '</span>';
    } else {
      out.warn.hidden = true;
      out.warn.innerHTML = '';
    }
  }

  F.autoCalc(form, function () { render(compute()); });

  var reset = document.getElementById('nrr-reset');
  if (reset) reset.addEventListener('click', function () { setTimeout(function () { render(compute()); }, 0); });
})();
