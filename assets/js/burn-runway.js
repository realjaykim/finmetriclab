/* Startup net burn & runway calculator */
(function () {
  'use strict';
  var F = window.FML;

  var form = document.getElementById('burn-form');
  if (!form) return;

  var el = {
    cash: document.getElementById('cash'),
    revenue: document.getElementById('revenue'),
    fixed: document.getElementById('fixed'),
    variable: document.getElementById('variable')
  };

  var out = {
    burn: document.getElementById('r-burn'),
    burnSub: document.getElementById('r-burn-sub'),
    flag: document.getElementById('r-flag'),
    runway: document.getElementById('r-runway'),
    runwaySub: document.getElementById('r-runway-sub'),
    date: document.getElementById('r-date'),
    gross: document.getElementById('r-gross'),
    cover: document.getElementById('r-cover'),
    coverSub: document.getElementById('r-cover-sub'),
    bars: document.getElementById('r-bars'),
    dCash: document.getElementById('d-cash'),
    dRevenue: document.getElementById('d-revenue'),
    dFixed: document.getElementById('d-fixed'),
    dVariable: document.getElementById('d-variable'),
    dGross: document.getElementById('d-gross'),
    dBurn: document.getElementById('d-burn'),
    dRunway: document.getElementById('d-runway'),
    dYear: document.getElementById('d-year'),
    warn: document.getElementById('r-warn')
  };

  function signed(n) {
    var v = Number(n) || 0;
    return (v < 0 ? '\u2212' : '+') + F.compact(Math.abs(v));
  }

  function zeroDate(months) {
    var d = new Date();
    d.setDate(d.getDate() + Math.round(months * 30.44));
    return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  }

  function compute() {
    var cash = F.parse(el.cash.value);
    var revenue = F.parse(el.revenue.value);
    var fixed = F.parse(el.fixed.value);
    var variable = F.parse(el.variable.value);

    var gross = fixed + variable;
    var netBurn = gross - revenue;
    var runway = netBurn > 0 ? cash / netBurn : Infinity;
    var coverage = gross > 0 ? (revenue / gross) * 100 : 0;

    return {
      cash: cash, revenue: revenue, fixed: fixed, variable: variable,
      gross: gross, netBurn: netBurn, runway: runway, coverage: coverage,
      afterYear: cash - netBurn * 12, afterYearBurn: netBurn * 12
    };
  }

  function render(d) {
    if (!d) return;

    if (d.netBurn > 0) {
      out.burn.innerHTML = F.money(d.netBurn, 0);
      out.flag.className = 'flag ' + (d.runway < 6 ? 'bad' : d.runway < 12 ? 'warn' : 'good');
      out.flag.textContent = d.runway < 6
        ? 'Under 6 months of cash — raise or cut now'
        : d.runway < 12
          ? 'Under 12 months — start the raise'
          : 'Runway above 12 months at this rate';
    } else if (d.netBurn < 0) {
      out.burn.innerHTML = signed(d.netBurn);
      out.flag.className = 'flag good';
      out.flag.textContent = 'Cash-flow positive — the balance grows each month';
    } else {
      out.burn.innerHTML = F.money(0, 0);
      out.flag.className = 'flag warn';
      out.flag.textContent = 'Exactly break-even — no buffer for surprises';
    }

    out.burnSub.textContent = F.money(d.gross, 0) + ' out − ' + F.money(d.revenue, 0) + ' in, per month';

    if (isFinite(d.runway)) {
      out.runway.innerHTML = d.runway.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '<small>months</small>';
      out.runwaySub.textContent = F.compact(d.cash) + ' ÷ ' + F.money(d.netBurn, 0) + ' net burn';
      out.date.innerHTML = zeroDate(d.runway);
    } else {
      out.runway.innerHTML = '∞';
      out.runwaySub.textContent = 'revenue covers all costs';
      out.date.innerHTML = '—';
    }

    out.gross.innerHTML = F.money(d.gross, 0);
    out.cover.innerHTML = F.pct(d.coverage, 0);
    out.coverSub.textContent = 'of ' + F.money(d.gross, 0) + ' monthly costs';

    var parts = [
      { label: 'Revenue', v: d.revenue, cls: 'good' },
      { label: 'Fixed', v: d.fixed, cls: 'on' },
      { label: 'Variable', v: d.variable, cls: 'mid' }
    ].filter(function (p) { return p.v > 0; });

    if (parts.length) {
      var max = Math.max.apply(null, parts.map(function (p) { return p.v; }));
      out.bars.innerHTML = parts.map(function (p) {
        var h = Math.max(8, Math.round((p.v / max) * 92));
        return '<div class="bar ' + p.cls + '"><i style="height:' + h + 'px"></i><span>' + p.label +
          '<br>' + F.compact(p.v) + '</span></div>';
      }).join('');
    } else {
      out.bars.innerHTML = '<div style="align-self:center;margin:auto;color:var(--muted-2);font-size:.82rem">Enter costs and revenue to see the split</div>';
    }

    out.dCash.textContent = F.money(d.cash, 0);
    out.dRevenue.textContent = F.money(d.revenue, 0);
    out.dFixed.textContent = F.money(d.fixed, 0);
    out.dVariable.textContent = F.money(d.variable, 0);
    out.dGross.textContent = F.money(d.gross, 0);
    out.dBurn.textContent = isFinite(d.netBurn) ? F.money(d.netBurn, 0) : '—';
    out.dRunway.textContent = isFinite(d.runway)
      ? d.runway.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' months'
      : 'not limited by burn';
    out.dYear.textContent = d.afterYear >= 0 ? F.money(d.afterYear, 0) : '−' + F.money(Math.abs(d.afterYear), 0);

    var msgs = [];
    if (d.cash <= 0) msgs.push('Enter the cash you actually have available; a zero reserve gives zero runway.');
    if (d.gross <= 0) msgs.push('Enter monthly fixed or variable costs — with no costs there is no burn to measure.');
    if (d.netBurn > 0 && d.runway < 6) msgs.push('Less than six months of cash at this rate. Either cut costs, close revenue or start financing conversations immediately.');
    if (d.netBurn > 0 && d.cash < d.netBurn * 3) msgs.push('The reserve covers under three months of net burn. One late invoice or one hardware purchase changes the picture.');
    if (d.variable > d.fixed) msgs.push('Variable costs exceed fixed costs. That is unusual outside inventory-heavy businesses — check whether COGS is being counted twice.');
    if (d.netBurn < 0) msgs.push('Revenue exceeds costs, so runway is not the constraint. Model a growth scenario instead: what happens to burn when you hire or spend more on acquisition?');

    if (msgs.length) {
      out.warn.hidden = false;
      out.warn.innerHTML = '<span aria-hidden="true">!</span><span>' + msgs.join('<br>') + '</span>';
    } else {
      out.warn.hidden = true;
      out.warn.innerHTML = '';
    }
  }

  F.autoCalc(form, function () { render(compute()); });

  var reset = document.getElementById('burn-reset');
  if (reset) reset.addEventListener('click', function () { setTimeout(function () { render(compute()); }, 0); });
})();
