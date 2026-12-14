/* SKU contribution margin & break-even calculator */
(function () {
  'use strict';
  var F = window.FML;

  var form = document.getElementById('sku-form');
  if (!form) return;

  var el = {
    price: document.getElementById('price'),
    cogs: document.getElementById('cogs'),
    ship: document.getElementById('ship'),
    fee: document.getElementById('fee'),
    returns: document.getElementById('returns'),
    fixed: document.getElementById('fixed')
  };

  var out = {
    cm: document.getElementById('r-cm'),
    cmSub: document.getElementById('r-cm-sub'),
    flag: document.getElementById('r-flag'),
    cmPct: document.getElementById('r-cm-pct'),
    cmPctSub: document.getElementById('r-cm-pct-sub'),
    beUnits: document.getElementById('r-be-units'),
    beSub: document.getElementById('r-be-sub'),
    beRev: document.getElementById('r-be-rev'),
    varCost: document.getElementById('r-var'),
    varSub: document.getElementById('r-var-sub'),
    bars: document.getElementById('r-bars'),
    dPrice: document.getElementById('d-price'),
    dReturns: document.getElementById('d-returns'),
    dNet: document.getElementById('d-net'),
    dCogs: document.getElementById('d-cogs'),
    dShip: document.getElementById('d-ship'),
    dFee: document.getElementById('d-fee'),
    dCm: document.getElementById('d-cm'),
    dGross: document.getElementById('d-gross'),
    dUnits: document.getElementById('d-units'),
    warn: document.getElementById('r-warn')
  };

  function signed(n) {
    var v = Number(n) || 0;
    return (v < 0 ? '\u2212' : '') + F.money(Math.abs(v), 2);
  }

  function compute() {
    var price = F.parse(el.price.value);
    var cogs = F.parse(el.cogs.value);
    var ship = F.parse(el.ship.value);
    var feePct = F.parse(el.fee.value);
    var returnPct = F.parse(el.returns.value);
    var fixed = F.parse(el.fixed.value);

    var returnsLoss = price * (returnPct / 100);
    var net = price - returnsLoss;
    var fee = price * (feePct / 100);
    var cm = net - cogs - ship - fee;
    var cmPct = net > 0 ? (cm / net) * 100 : 0;
    var gross = price - cogs;
    var grossPct = price > 0 ? (gross / price) * 100 : 0;
    var beUnits = cm > 0 ? fixed / cm : Infinity;
    var beRev = isFinite(beUnits) ? beUnits * net : Infinity;
    var varCost = price - cm;

    return {
      price: price, cogs: cogs, ship: ship, feePct: feePct, returnPct: returnPct, fixed: fixed,
      returnsLoss: returnsLoss, net: net, fee: fee, cm: cm, cmPct: cmPct,
      gross: gross, grossPct: grossPct, beUnits: beUnits, beRev: beRev, varCost: varCost
    };
  }

  function render(d) {
    if (!d) return;

    out.cm.innerHTML = signed(d.cm);
    out.cmSub.textContent = d.price > 0
      ? 'net revenue ' + F.money(d.net, 2) + ' − ' + F.money(d.varCost - d.returnsLoss, 2) + ' of costs'
      : 'enter a price above zero';

    var flag;
    if (d.price <= 0) flag = { cls: 'warn', text: 'Enter a selling price to start' };
    else if (d.cm <= 0) flag = { cls: 'bad', text: 'Negative contribution — every unit shipped loses money' };
    else if (d.cmPct < 20) flag = { cls: 'warn', text: 'Thin margin — under 20% of net revenue' };
    else if (d.cmPct >= 40) flag = { cls: 'good', text: 'Strong margin — 40% or more of net revenue' };
    else flag = { cls: 'good', text: 'Workable margin — 20–40% of net revenue' };
    out.flag.className = 'flag ' + flag.cls;
    out.flag.textContent = flag.text;

    out.cmPct.innerHTML = F.pct(d.cmPct, 1);
    out.cmPctSub.textContent = 'premium: gross margin ' + F.pct(d.grossPct, 1);
    out.beUnits.innerHTML = isFinite(d.beUnits) ? Math.ceil(d.beUnits).toLocaleString('en-US') + '<small>units</small>' : '—';
    out.beSub.textContent = isFinite(d.beUnits) ? F.money(d.fixed, 0) + ' fixed ÷ ' + F.money(d.cm, 2) : 'no positive margin';
    out.beRev.innerHTML = isFinite(d.beRev) ? F.compact(d.beRev) : '—';
    out.varCost.innerHTML = F.money(d.varCost, 2);
    out.varSub.textContent = F.pct(d.price > 0 ? (d.varCost / d.price) * 100 : 0, 1) + ' of price';

    /* price decomposition bars */
    var parts = [
      { label: 'COGS', v: d.cogs, cls: 'on' },
      { label: 'Ship', v: d.ship, cls: 'mid' },
      { label: 'Fees', v: d.fee, cls: 'mid' },
      { label: 'Returns', v: d.returnsLoss, cls: 'mid' },
      { label: 'Margin', v: Math.max(0, d.cm), cls: 'good' }
    ].filter(function (p) { return p.v > 0; });

    if (d.price > 0 && parts.length) {
      var max = Math.max.apply(null, parts.map(function (p) { return p.v; }));
      out.bars.innerHTML = parts.map(function (p) {
        var h = Math.max(8, Math.round((p.v / max) * 92));
        return '<div class="bar ' + p.cls + '"><i style="height:' + h + 'px"></i><span>' + p.label +
          '<br>' + F.money(p.v, 2) + '</span></div>';
      }).join('');
    } else {
      out.bars.innerHTML = '<div style="align-self:center;margin:auto;color:var(--muted-2);font-size:.82rem">Enter a price and costs to see the split</div>';
    }

    out.dPrice.textContent = F.money(d.price, 2);
    out.dReturns.textContent = '−' + F.money(d.returnsLoss, 2) + ' (' + F.pct(d.returnPct, 1) + ')';
    out.dNet.textContent = F.money(d.net, 2);
    out.dCogs.textContent = '−' + F.money(d.cogs, 2);
    out.dShip.textContent = '−' + F.money(d.ship, 2);
    out.dFee.textContent = '−' + F.money(d.fee, 2) + ' (' + F.pct(d.feePct, 1) + ')';
    out.dCm.textContent = signed(d.cm);
    out.dGross.textContent = F.money(d.gross, 2) + ' (' + F.pct(d.grossPct, 1) + ')';
    out.dUnits.textContent = isFinite(d.beUnits) ? Math.ceil(d.beUnits).toLocaleString('en-US') + ' units' : '—';

    var msgs = [];
    if (d.price <= 0) msgs.push('Enter a selling price above zero.');
    if (d.price > 0 && d.cm <= 0) msgs.push('Variable costs exceed net revenue. Raise the price, cut COGS or shipping, or reduce fees before scaling this SKU.');
    if (d.returnPct >= 25) msgs.push('A ' + F.pct(d.returnPct, 1) + ' return rate removes ' + F.money(d.returnsLoss, 2) + ' of revenue per unit. Check whether the rate includes exchanges.');
    if (d.feePct > 25) msgs.push('Fees of ' + F.pct(d.feePct, 1) + ' are high; confirm whether marketplace commission, payment processing and fulfilment are being counted twice.');
    if (d.price > 0 && d.cm > 0 && isFinite(d.beUnits) && d.beUnits > 5000) msgs.push('Break-even needs ' + Math.ceil(d.beUnits).toLocaleString('en-US') + ' units a month. At a 30-day month that is ' + Math.ceil(d.beUnits / 30).toLocaleString('en-US') + ' a day — check whether the channel can deliver it.');
    if (d.fixed <= 0) msgs.push('With no fixed costs entered, break-even units collapse to zero. Add the monthly costs this SKU has to cover.');

    if (msgs.length) {
      out.warn.hidden = false;
      out.warn.innerHTML = '<span aria-hidden="true">!</span><span>' + msgs.join('<br>') + '</span>';
    } else {
      out.warn.hidden = true;
      out.warn.innerHTML = '';
    }
  }

  F.autoCalc(form, function () { render(compute()); });

  var reset = document.getElementById('sku-reset');
  if (reset) reset.addEventListener('click', function () { setTimeout(function () { render(compute()); }, 0); });
})();
