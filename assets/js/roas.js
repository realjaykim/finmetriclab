/* Break-even ROAS calculator */
(function () {
  'use strict';
  var F = window.FML;

  var form = document.getElementById('roas-form');
  if (!form) return;

  var el = {
    price: document.getElementById('price'),
    cogs: document.getElementById('cogs'),
    shipping: document.getElementById('shipping'),
    fee: document.getElementById('fee'),
    adspend: document.getElementById('adspend'),
    orders: document.getElementById('orders')
  };

  var out = {
    be: document.getElementById('r-be'),
    beSub: document.getElementById('r-be-sub'),
    flag: document.getElementById('r-flag'),
    net: document.getElementById('r-net'),
    netSub: document.getElementById('r-net-sub'),
    cm: document.getElementById('r-cm'),
    cmSub: document.getElementById('r-cm-sub'),
    target: document.getElementById('r-target'),
    actual: document.getElementById('r-actual'),
    actualSub: document.getElementById('r-actual-sub'),
    bars: document.getElementById('r-bars'),
    lgBe: document.getElementById('lg-be'),
    lgTarget: document.getElementById('lg-target'),
    lgActual: document.getElementById('lg-actual'),
    dRev: document.getElementById('d-rev'),
    dCm: document.getElementById('d-cm'),
    dAd: document.getElementById('d-ad'),
    dNet: document.getElementById('d-net'),
    dMaxad: document.getElementById('d-maxad'),
    dCpa: document.getElementById('d-cpa'),
    warn: document.getElementById('r-warn')
  };

  function signed(n, digits) {
    var v = Number(n) || 0;
    return (v < 0 ? '\u2212' : '') + F.money(Math.abs(v), digits);
  }

  function compute() {
    var price = F.parse(el.price.value);
    var cogs = F.parse(el.cogs.value);
    var shipping = F.parse(el.shipping.value);
    var feePct = F.parse(el.fee.value);
    var adspend = F.parse(el.adspend.value);
    var orders = F.parse(el.orders.value);

    var fee = price * feePct / 100;
    var cm = price - cogs - shipping - fee;
    var cmPct = price > 0 ? (cm / price) * 100 : 0;
    var be = cm > 0 ? price / cm : Infinity;
    var targetBase = cm - 0.2 * price;
    var target = targetBase > 0 ? price / targetBase : NaN;
    var actual = adspend > 0 && price > 0 ? (orders * price) / adspend : NaN;
    var adCostPerOrder = orders > 0 ? adspend / orders : NaN;
    var netPerOrder = cm - adCostPerOrder;
    var revenue = orders * price;
    var contribution = orders * cm;
    var net = contribution - adspend;

    return {
      price: price, cogs: cogs, shipping: shipping, feePct: feePct, fee: fee,
      adspend: adspend, orders: orders,
      cm: cm, cmPct: cmPct, be: be, target: target, actual: actual,
      adCostPerOrder: adCostPerOrder, netPerOrder: netPerOrder,
      revenue: revenue, contribution: contribution, net: net
    };
  }

  function render(d) {
    if (!d) return;

    /* hero */
    if (!isFinite(d.be)) {
      out.be.innerHTML = '—';
      out.beSub.textContent = 'Contribution margin is zero or negative — no ROAS makes this order profitable.';
    } else {
      out.be.innerHTML = F.x(d.be, 2);
      out.beSub.textContent = 'Every $1 of ad spend must return at least ' + F.money(d.be, 2) + ' in revenue.';
    }

    var flag = { cls: 'warn', text: '' };
    if (d.cm <= 0) {
      flag = { cls: 'bad', text: 'Negative margin before ads — fix price or costs first' };
    } else if (isNaN(d.actual)) {
      flag = { cls: 'warn', text: 'Add monthly orders to compare your actual ROAS' };
    } else if (!isNaN(d.target) && d.actual >= d.target) {
      flag = { cls: 'good', text: 'Above the 20% net margin target' };
    } else if (d.actual >= d.be) {
      flag = { cls: 'warn', text: 'Profitable, but below a 20% net margin' };
    } else {
      flag = { cls: 'bad', text: 'Below break-even — losing money on ads' };
    }
    out.flag.className = 'flag ' + flag.cls;
    out.flag.textContent = flag.text;

    /* kpis */
    if (isNaN(d.adCostPerOrder)) {
      out.net.innerHTML = '—';
      out.netSub.textContent = 'needs orders + ad spend';
    } else {
      out.net.innerHTML = signed(d.netPerOrder, 2);
      out.netSub.textContent = 'ad spend ' + F.money(d.adCostPerOrder, 2) + ' / order';
    }

    out.cm.innerHTML = signed(d.cm, 2);
    out.cmSub.textContent = F.pct(d.cmPct) + ' of price';
    out.target.innerHTML = isNaN(d.target) ? '—' : F.x(d.target, 2);
    out.target.title = isNaN(d.target) ? 'Not achievable at a 20% net margin with these costs' : '';
    out.actual.innerHTML = isNaN(d.actual) ? '—' : F.x(d.actual, 2);
    out.actualSub.textContent = isNaN(d.actual) ? 'needs orders + ad spend' : d.orders + ' orders on ' + F.money(d.adspend, 0);

    /* bars */
    var vals = [
      { label: 'Break-even', v: d.be, cls: 'on' },
      { label: '20% margin', v: d.target, cls: 'mid' },
      { label: 'Actual', v: d.actual, cls: 'good' }
    ].filter(function (x) { return isFinite(x.v) && x.v > 0; });

    if (vals.length) {
      var max = Math.max.apply(null, vals.map(function (x) { return x.v; }));
      out.bars.innerHTML = vals.map(function (x) {
        var h = Math.max(10, Math.round((x.v / max) * 96));
        return '<div class="bar ' + x.cls + '"><i style="height:' + h + 'px"></i><span>' + x.label + '<br>' + F.x(x.v, 2) + '</span></div>';
      }).join('');
      if (out.lgBe) {
        out.lgBe.textContent = isFinite(d.be) ? F.x(d.be, 2) : '—';
        out.lgTarget.textContent = isFinite(d.target) ? F.x(d.target, 2) : '—';
        out.lgActual.textContent = isFinite(d.actual) ? F.x(d.actual, 2) : '—';
      }
    } else {
      out.bars.innerHTML = '<div style="align-self:center;margin:auto;color:var(--muted-2);font-size:.82rem">Enter a positive price and cost to see the comparison</div>';
    }

    /* volume table */
    out.dRev.textContent = F.money(d.revenue, 2);
    out.dCm.textContent = signed(d.contribution, 2);
    out.dAd.textContent = F.money(d.adspend, 2);
    out.dNet.textContent = signed(d.net, 2);
    out.dMaxad.textContent = F.money(Math.max(0, d.contribution), 2);
    out.dCpa.textContent = d.cm > 0 ? F.money(d.cm, 2) : '—';

    /* warnings */
    var msgs = [];
    if (d.price <= 0) msgs.push('Enter a product price above zero to get a break-even ROAS.');
    if (d.price > 0 && d.cm <= 0) msgs.push('At these costs you lose money on every order before any ad spend. Raise the price, cut COGS/shipping, or fix the payment fee input.');
    if (d.cm > 0 && isNaN(d.target)) msgs.push('A 20% net margin is not reachable at this price: contribution margin is smaller than 20% of the price. The maximum sustainable ad spend per order is ' + F.money(d.cm, 2) + '.');
    if (isFinite(d.actual) && isFinite(d.be) && d.actual < d.be) msgs.push('Your actual ROAS of ' + F.x(d.actual, 2) + ' is below break-even (' + F.x(d.be, 2) + '). At this volume the campaign loses ' + F.money(Math.abs(d.net), 2) + '.');
    if (d.feePct > 10) msgs.push('Payment fee of ' + F.pct(d.feePct) + ' looks high for card processing — double-check whether it includes platform or marketplace fees.');

    if (msgs.length) {
      out.warn.hidden = false;
      out.warn.innerHTML = '<span aria-hidden="true">!</span><span>' + msgs.join('<br>') + '</span>';
    } else {
      out.warn.hidden = true;
      out.warn.innerHTML = '';
    }
  }

  F.autoCalc(form, function () { render(compute()); });

  var reset = document.getElementById('roas-reset');
  if (reset) reset.addEventListener('click', function () { setTimeout(function () { render(compute()); }, 0); });
})();
