/* Freelance hourly rate & tax reserve calculator */
(function () {
  'use strict';
  var F = window.FML;

  var form = document.getElementById('fr-form');
  if (!form) return;

  var el = {
    net: document.getElementById('net'),
    hours: document.getElementById('hours'),
    weeks: document.getElementById('weeks'),
    expenses: document.getElementById('expenses'),
    tax: document.getElementById('tax')
  };

  var out = {
    hourly: document.getElementById('r-hourly'),
    hourlySub: document.getElementById('r-hourly-sub'),
    flag: document.getElementById('r-flag'),
    day: document.getElementById('r-day'),
    reserve: document.getElementById('r-reserve'),
    revenue: document.getElementById('r-revenue'),
    hours: document.getElementById('r-hours'),
    hoursSub: document.getElementById('r-hours-sub'),
    dExp: document.getElementById('d-exp'),
    dProfit: document.getElementById('d-profit'),
    dTax: document.getElementById('d-tax'),
    dNet: document.getElementById('d-net'),
    dMonthly: document.getElementById('d-monthly'),
    sens: document.getElementById('r-sens'),
    warn: document.getElementById('r-warn')
  };

  function compute() {
    var net = F.parse(el.net.value);
    var hours = F.clamp(F.parse(el.hours.value), 0, 60);
    var weeksOff = F.clamp(F.parse(el.weeks.value), 0, 52);
    var expenses = F.parse(el.expenses.value);
    var taxPct = F.clamp(F.parse(el.tax.value), 0, 60);

    var t = taxPct / 100;
    var weeksWorked = 52 - weeksOff;
    var hoursYear = hours * weeksWorked;
    var revenue = t < 1 ? net / (1 - t) + expenses : Infinity;
    var profit = revenue - expenses;
    var annualTax = profit * t;
    var hourly = hoursYear > 0 && isFinite(revenue) ? revenue / hoursYear : Infinity;

    return {
      net: net, hours: hours, weeksOff: weeksOff, expenses: expenses, taxPct: taxPct,
      weeksWorked: weeksWorked, hoursYear: hoursYear, revenue: revenue,
      profit: profit, annualTax: annualTax, hourly: hourly,
      day: hourly * 8, monthlyReserve: isFinite(annualTax) ? annualTax / 12 : Infinity
    };
  }

  function render(d) {
    if (!d) return;

    out.hourly.innerHTML = isFinite(d.hourly) ? F.money(d.hourly, 2) : '—';
    out.hourlySub.textContent = 'across ' + Math.round(d.hoursYear) + ' billable hours a year (' + d.hours + ' h × ' + d.weeksWorked + ' weeks)';

    var flag;
    if (d.net <= 0) {
      flag = { cls: 'warn', text: 'Set a target net income to get a rate' };
    } else if (d.hoursYear <= 0) {
      flag = { cls: 'bad', text: 'No billable hours — raise hours or cut weeks off' };
    } else if (d.hours >= 40) {
      flag = { cls: 'warn', text: '40+ billable hours is unusual — admin time is unpaid' };
    } else if (d.taxPct >= 100) {
      flag = { cls: 'bad', text: 'Tax rate of 100% leaves nothing to keep' };
    } else {
      flag = { cls: 'good', text: 'Rate covers tax, expenses and your target' };
    }
    out.flag.className = 'flag ' + flag.cls;
    out.flag.textContent = flag.text;

    out.day.innerHTML = isFinite(d.day) ? F.money(d.day, 0) : '—';
    out.reserve.innerHTML = isFinite(d.monthlyReserve) ? F.money(d.monthlyReserve, 0) : '—';
    out.revenue.innerHTML = isFinite(d.revenue) ? F.money(d.revenue, 0) : '—';
    out.hours.innerHTML = Math.round(d.hoursYear) + '<small>h</small>';
    out.hoursSub.innerHTML = d.hours + ' h × ' + d.weeksWorked + ' weeks';

    out.dExp.textContent = F.money(d.expenses, 0);
    out.dProfit.textContent = isFinite(d.profit) ? F.money(d.profit, 0) : '—';
    out.dTax.textContent = isFinite(d.annualTax) ? F.money(d.annualTax, 0) : '—';
    out.dNet.textContent = F.money(d.net, 0);
    out.dMonthly.textContent = isFinite(d.revenue) ? F.money(d.revenue / 12, 0) : '—';

    /* sensitivity */
    if (isFinite(d.revenue) && d.weeksWorked > 0) {
      var options = [d.hours - 10, d.hours - 5, d.hours, d.hours + 5, d.hours + 10]
        .filter(function (h) { return h >= 1 && h <= 60; });
      /* keep unique values in order */
      options = options.filter(function (h, i) { return options.indexOf(h) === i; });
      out.sens.innerHTML = options.map(function (h) {
        var hy = h * d.weeksWorked;
        var rate = hy > 0 ? d.revenue / hy : 0;
        var isCurrent = h === d.hours;
        var style = isCurrent ? ' style="font-weight:750;background:var(--brand-soft)"' : '';
        return '<tr' + style + '>' +
          '<td style="padding:8px 0;border-bottom:1px solid var(--line)">' + h + ' h' + (isCurrent ? ' (current)' : '') + '</td>' +
          '<td style="padding:8px 0;border-bottom:1px solid var(--line);text-align:right;font-variant-numeric:tabular-nums">' + F.money(rate, 2) + '</td>' +
          '<td style="padding:8px 0;border-bottom:1px solid var(--line);text-align:right;font-variant-numeric:tabular-nums">' + F.money(rate * 8, 0) + '</td>' +
          '</tr>';
      }).join('');
    } else {
      out.sens.innerHTML = '<tr><td colspan="3" style="padding:10px 0;color:var(--muted-2)">Enter a target income and billable hours</td></tr>';
    }

    var msgs = [];
    if (d.net <= 0) msgs.push('Enter the annual net income you want to keep (after tax and expenses).');
    if (d.hoursYear <= 0) msgs.push('With this many weeks off there are no billable hours left to spread the revenue over.');
    if (d.taxPct >= 100) msgs.push('An effective tax rate of 100% or more cannot be grossed up. Check the input.');
    if (d.hours > 35) msgs.push('Billing ' + d.hours + ' hours a week leaves almost no time for sales, admin or invoicing. Most independent operators bill 20–30 hours.');
    if (d.hoursYear > 0 && d.hoursYear < 800) msgs.push('Only ' + Math.round(d.hoursYear) + ' billable hours a year — the rate has to carry a lot of fixed cost. Consider whether the target income is realistic at this capacity.');

    if (msgs.length) {
      out.warn.hidden = false;
      out.warn.innerHTML = '<span aria-hidden="true">!</span><span>' + msgs.join('<br>') + '</span>';
    } else {
      out.warn.hidden = true;
      out.warn.innerHTML = '';
    }
  }

  F.autoCalc(form, function () { render(compute()); });

  var reset = document.getElementById('fr-reset');
  if (reset) reset.addEventListener('click', function () { setTimeout(function () { render(compute()); }, 0); });
})();
