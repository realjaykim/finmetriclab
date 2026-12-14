/* Ad spend pacing & projected month-end spend */
(function () {
  'use strict';
  var F = window.FML;

  var form = document.getElementById('pacing-form');
  if (!form) return;

  var METER_MAX = 160; /* meter scale: 0–160% of plan */

  var el = {
    budget: document.getElementById('budget'),
    days: document.getElementById('days'),
    elapsed: document.getElementById('elapsed'),
    spent: document.getElementById('spent')
  };

  var out = {
    pacing: document.getElementById('r-pacing'),
    pacingSub: document.getElementById('r-pacing-sub'),
    flag: document.getElementById('r-flag'),
    projected: document.getElementById('r-projected'),
    projectedSub: document.getElementById('r-projected-sub'),
    remaining: document.getElementById('r-remaining'),
    remainingSub: document.getElementById('r-remaining-sub'),
    daily: document.getElementById('r-daily'),
    average: document.getElementById('r-average'),
    averageSub: document.getElementById('r-average-sub'),
    meterVal: document.getElementById('r-meter-val'),
    meterFill: document.getElementById('r-meter-fill'),
    bars: document.getElementById('r-bars'),
    dBudget: document.getElementById('d-budget'),
    dSpent: document.getElementById('d-spent'),
    dConsumed: document.getElementById('d-consumed'),
    dElapsed: document.getElementById('d-elapsed'),
    dEven: document.getElementById('d-even'),
    dPacing: document.getElementById('d-pacing'),
    dProjected: document.getElementById('d-projected'),
    dDelta: document.getElementById('d-delta'),
    warn: document.getElementById('r-warn')
  };

  function compute() {
    var budget = F.parse(el.budget.value);
    var days = Math.max(1, Math.round(F.parse(el.days.value)) || 0);
    var elapsed = F.clamp(Math.round(F.parse(el.elapsed.value)) || 0, 0, days);
    var spent = F.parse(el.spent.value);

    var consumed = budget > 0 ? (spent / budget) * 100 : 0;
    var monthPct = (elapsed / days) * 100;
    var even = budget * (elapsed / days);
    var pacing = monthPct > 0 && budget > 0 ? (consumed / monthPct) * 100 : NaN;
    var projected = elapsed > 0 ? (spent / elapsed) * days : 0;
    var remaining = budget - spent;
    var daysLeft = days - elapsed;
    var daily = daysLeft > 0 ? remaining / daysLeft : NaN;
    var average = elapsed > 0 ? spent / elapsed : 0;

    return {
      budget: budget, days: days, elapsed: elapsed, spent: spent,
      consumed: consumed, monthPct: monthPct, even: even, pacing: pacing,
      projected: projected, remaining: remaining, daysLeft: daysLeft,
      daily: daily, average: average, delta: projected - budget
    };
  }

  function render(d) {
    if (!d) return;

    if (!isFinite(d.pacing)) {
      out.pacing.innerHTML = '—';
      out.pacingSub.textContent = 'Enter a budget and at least one elapsed day';
      out.flag.className = 'flag warn';
      out.flag.textContent = 'Input needed';
      out.meterFill.style.width = '0%';
      out.meterVal.textContent = '—';
    } else {
      out.pacing.innerHTML = F.pct(d.pacing, 1);
      out.pacingSub.textContent = F.pct(d.consumed, 1) + ' of budget used, ' + F.pct(d.monthPct, 1) + ' of the month gone';

      var flag;
      if (d.pacing > 115) flag = { cls: 'bad', text: 'Overspending — heading for ' + F.compact(Math.max(0, d.delta)) + ' over budget' };
      else if (d.pacing > 105) flag = { cls: 'warn', text: 'Slightly ahead of plan' };
      else if (d.pacing >= 95) flag = { cls: 'good', text: 'On plan' };
      else if (d.pacing >= 85) flag = { cls: 'warn', text: 'Slightly behind plan' };
      else flag = { cls: 'bad', text: 'Underspending — needs ' + (isFinite(d.daily) ? F.money(d.daily, 0) : '—') + ' a day to catch up' };
      out.flag.className = 'flag ' + flag.cls;
      out.flag.textContent = flag.text;

      var w = Math.max(0, Math.min(100, (d.pacing / METER_MAX) * 100));
      out.meterFill.style.width = w + '%';
      out.meterFill.className = 'fill ' + (d.pacing > 115 ? 'bad' : d.pacing > 105 ? 'warn' : 'brand');
      out.meterVal.textContent = F.pct(d.pacing, 1);
    }

    out.projected.innerHTML = F.compact(d.projected);
    out.projectedSub.textContent = (d.delta >= 0 ? 'over budget by ' : 'under budget by ') + F.compact(Math.abs(d.delta));
    out.remaining.innerHTML = F.compact(d.remaining);
    out.remainingSub.textContent = d.daysLeft + (d.daysLeft === 1 ? ' day left' : ' days left');
    out.daily.innerHTML = isFinite(d.daily) ? F.money(Math.max(0, d.daily), 0) : '—';
    out.average.innerHTML = F.money(d.average, 0);
    out.averageSub.textContent = F.money(d.spent, 0) + ' ÷ ' + d.elapsed + ' days';

    var parts = [
      { label: 'Spent', v: d.spent, cls: 'on' },
      { label: 'Projected', v: Math.max(0, d.projected), cls: 'mid' },
      { label: 'Budget', v: d.budget, cls: 'good' }
    ].filter(function (p) { return p.v > 0; });

    if (parts.length) {
      var max = Math.max.apply(null, parts.map(function (p) { return p.v; }));
      out.bars.innerHTML = parts.map(function (p) {
        var h = Math.max(8, Math.round((p.v / max) * 92));
        return '<div class="bar ' + p.cls + '"><i style="height:' + h + 'px"></i><span>' + p.label +
          '<br>' + F.compact(p.v) + '</span></div>';
      }).join('');
    } else {
      out.bars.innerHTML = '<div style="align-self:center;margin:auto;color:var(--muted-2);font-size:.82rem">Enter a budget and spend to see the comparison</div>';
    }

    out.dBudget.textContent = F.money(d.budget, 0);
    out.dSpent.textContent = F.money(d.spent, 0);
    out.dConsumed.textContent = F.pct(d.consumed, 1);
    out.dElapsed.textContent = d.elapsed + ' / ' + d.days + ' days (' + F.pct(d.monthPct, 1) + ')';
    out.dEven.textContent = F.money(d.even, 0);
    out.dPacing.textContent = isFinite(d.pacing) ? F.pct(d.pacing, 1) : '—';
    out.dProjected.textContent = F.money(d.projected, 0);
    out.dDelta.textContent = (d.delta >= 0 ? '+' : '−') + F.money(Math.abs(d.delta), 0);

    var msgs = [];
    if (d.budget <= 0) msgs.push('Enter a monthly budget above zero to measure pacing.');
    if (d.elapsed <= 0) msgs.push('Days elapsed must be at least 1 for a projection; on day zero there is no rate to extrapolate.');
    if (d.spent > d.budget) msgs.push('Spend has already passed the monthly budget by ' + F.money(d.spent - d.budget, 0) + '. Pause or reallocate before the month ends.');
    if (isFinite(d.daily) && d.daily < 0) msgs.push('No budget remains, so the daily figure for the rest of the month is negative.');
    if (isFinite(d.pacing) && d.pacing < 70 && d.daysLeft <= 7) msgs.push('With ' + d.daysLeft + ' days left and pacing at ' + F.pct(d.pacing, 1) + ', closing the gap would need ' + F.money(d.daily, 0) + ' a day. Decide whether that spend is worth it rather than letting it happen by default.');
    if (d.daysLeft === 0 && d.remaining > 0) msgs.push('The month is over with ' + F.money(d.remaining, 0) + ' of budget unspent.');

    if (msgs.length) {
      out.warn.hidden = false;
      out.warn.innerHTML = '<span aria-hidden="true">!</span><span>' + msgs.join('<br>') + '</span>';
    } else {
      out.warn.hidden = true;
      out.warn.innerHTML = '';
    }
  }

  F.autoCalc(form, function () { render(compute()); });

  var reset = document.getElementById('pacing-reset');
  if (reset) reset.addEventListener('click', function () { setTimeout(function () { render(compute()); }, 0); });
})();
