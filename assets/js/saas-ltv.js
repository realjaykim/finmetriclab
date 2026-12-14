/* SaaS LTV / CAC & payback calculator */
(function () {
  'use strict';
  var F = window.FML;

  var form = document.getElementById('ltv-form');
  if (!form) return;

  var el = {
    arpa: document.getElementById('arpa'),
    gm: document.getElementById('gm'),
    churn: document.getElementById('churn'),
    cac: document.getElementById('cac')
  };

  var out = {
    ltv: document.getElementById('r-ltv'),
    ltvSub: document.getElementById('r-ltv-sub'),
    flag: document.getElementById('r-flag'),
    ratio: document.getElementById('r-ratio'),
    payback: document.getElementById('r-payback'),
    life: document.getElementById('r-life'),
    gp: document.getElementById('r-gp'),
    mRatio: document.getElementById('m-ratio'),
    mFill: document.getElementById('m-fill'),
    mPayback: document.getElementById('m-payback'),
    mPayFill: document.getElementById('m-pay-fill'),
    dAnnual: document.getElementById('d-annual'),
    dYeargp: document.getElementById('d-yeargp'),
    dTotal: document.getElementById('d-total'),
    dMaxcac: document.getElementById('d-maxcac'),
    dSurplus: document.getElementById('d-surplus'),
    warn: document.getElementById('r-warn')
  };

  function signed(n, digits) {
    return (n < 0 ? '\u2212' : '') + F.money(Math.abs(n), digits === undefined ? 0 : digits);
  }

  function compute() {
    var arpa = F.parse(el.arpa.value);
    var gmPct = F.clamp(F.parse(el.gm.value), 0, 100);
    var churnPct = F.clamp(F.parse(el.churn.value), 0, 100);
    var cac = F.parse(el.cac.value);

    var gpMonth = arpa * gmPct / 100;
    var churn = churnPct / 100;
    var ltv = churn > 0 ? gpMonth / churn : (gpMonth > 0 ? Infinity : 0);
    var lifetime = churn > 0 ? 1 / churn : Infinity;
    var ratio = cac > 0 && isFinite(ltv) ? ltv / cac : NaN;
    var payback = gpMonth > 0 ? cac / gpMonth : Infinity;
    var annualChurn = 1 - Math.pow(1 - churn, 12);
    var yearGp = gpMonth * 12;
    var maxCac = isFinite(ltv) ? ltv / 3 : Infinity;

    return {
      arpa: arpa, gmPct: gmPct, churnPct: churnPct, cac: cac,
      gpMonth: gpMonth, ltv: ltv, lifetime: lifetime,
      ratio: ratio, payback: payback, annualChurn: annualChurn,
      yearGp: yearGp, maxCac: maxCac
    };
  }

  function render(d) {
    if (!d) return;

    out.ltv.innerHTML = isFinite(d.ltv) ? F.money(d.ltv, 0) : '—';
    out.ltvSub.textContent = F.money(d.arpa, 0) + ' ARPA × ' + F.pct(d.gmPct, 0) + ' margin ÷ ' + F.pct(d.churnPct, 1) + ' churn';

    var flag;
    if (!isFinite(d.ltv) || d.ltv <= 0) {
      flag = { cls: 'warn', text: 'Enter ARPA and churn above zero' };
    } else if (isNaN(d.ratio)) {
      flag = { cls: 'warn', text: 'Add CAC to see acquisition efficiency' };
    } else if (d.ratio < 1) {
      flag = { cls: 'bad', text: 'Below 1:1 — acquisition destroys value' };
    } else if (d.ratio < 3) {
      flag = { cls: 'warn', text: 'Below the 3:1 benchmark' };
    } else if (d.ratio > 8) {
      flag = { cls: 'good', text: 'Very high ratio — check CAC completeness' };
    } else {
      flag = { cls: 'good', text: 'Healthy — at or above 3:1' };
    }
    out.flag.className = 'flag ' + flag.cls;
    out.flag.textContent = flag.text;

    out.ratio.textContent = isNaN(d.ratio) ? '—' : d.ratio.toFixed(2) + '×';
    out.payback.innerHTML = isFinite(d.payback) ? d.payback.toFixed(1) + '<small>mo</small>' : '—';
    out.life.innerHTML = isFinite(d.lifetime) ? d.lifetime.toFixed(1) + '<small>mo</small>' : '—';
    out.gp.textContent = F.money(d.gpMonth, 0);

    /* ratio meter: 0 – 5× */
    out.mRatio.textContent = isNaN(d.ratio) ? '—' : d.ratio.toFixed(2) + ':1';
    var ratioPct = isNaN(d.ratio) ? 0 : F.clamp((d.ratio / 5) * 100, 0, 100);
    out.mFill.style.width = ratioPct + '%';
    out.mFill.className = 'fill' + (isNaN(d.ratio) ? '' : d.ratio < 1 ? ' bad' : d.ratio < 3 ? ' warn' : '');

    /* payback meter: 0 – 36 months */
    out.mPayback.textContent = isFinite(d.payback) ? d.payback.toFixed(1) + ' months' : '—';
    var payPct = isFinite(d.payback) ? F.clamp((d.payback / 36) * 100, 0, 100) : 100;
    out.mPayFill.style.width = payPct + '%';
    out.mPayFill.className = 'fill' + (!isFinite(d.payback) ? ' bad' : d.payback > 18 ? ' bad' : d.payback > 12 ? ' warn' : '');

    out.dAnnual.textContent = F.pct(d.annualChurn * 100, 1) + ' per year';
    out.dYeargp.textContent = F.money(d.yearGp, 0);
    out.dTotal.textContent = isFinite(d.ltv) ? F.money(d.ltv, 0) : '—';
    out.dMaxcac.textContent = isFinite(d.maxCac) ? F.money(d.maxCac, 0) : '—';
    out.dSurplus.textContent = isFinite(d.ltv) ? signed(d.ltv - d.cac, 0) : '—';

    var msgs = [];
    if (d.arpa <= 0) msgs.push('Enter ARPA above zero — LTV scales directly with revenue per account.');
    if (d.churnPct <= 0) msgs.push('Churn of 0% implies an infinite lifetime. Use your best available cohort figure, even if it is a range.');
    if (d.churnPct > 15) msgs.push('Monthly churn above 15% means the average customer leaves within about 7 months. Check whether this is a logo-churn figure from a very early cohort.');
    if (d.cac <= 0) msgs.push('Enter CAC to get the LTV:CAC ratio and payback period.');
    if (isFinite(d.payback) && d.payback > 24) msgs.push('Payback of ' + d.payback.toFixed(1) + ' months ties up a lot of cash per customer. Confirm you can fund that gap before scaling spend.');
    if (isFinite(d.ratio) && d.ratio < 1) msgs.push('You are spending more to acquire a customer than their lifetime gross profit. Raise price, improve retention, or reduce CAC before increasing spend.');

    if (msgs.length) {
      out.warn.hidden = false;
      out.warn.innerHTML = '<span aria-hidden="true">!</span><span>' + msgs.join('<br>') + '</span>';
    } else {
      out.warn.hidden = true;
      out.warn.innerHTML = '';
    }
  }

  F.autoCalc(form, function () { render(compute()); });

  var reset = document.getElementById('ltv-reset');
  if (reset) reset.addEventListener('click', function () { setTimeout(function () { render(compute()); }, 0); });
})();
