/* Playground: five isolated, simulated demos. No external systems. */
(function () {
  'use strict';
  var tabsHost = document.getElementById('pgTabs');
  var body = document.getElementById('pgBody');
  var title = document.getElementById('pgTitle');
  var link = document.getElementById('pgProjectLink');
  var note = document.getElementById('pgNote');
  if (!tabsHost || !body) return;

  var timers = [];
  function later(fn, ms) { var t = setInterval(fn, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(clearInterval); timers = []; }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function naira(n) {
    return '₦' + Math.round(n).toLocaleString('en-NG');
  }
  function clear(host) { while (host.firstChild) host.removeChild(host.firstChild); }

  var DEMOS = [
    { id: 'smarttank', label: 'SmartTank IoT', project: 'smarttank', note: 'Simulated tank telemetry — not connected to real sensor hardware or a production dashboard.' },
    { id: 'pos', label: 'POS terminal', project: 'pos', note: 'Simulated checkout with generated receipts. No payment processor is involved and no sale is recorded anywhere.' },
    { id: 'seepoint', label: 'Seepoint banking', project: 'seepoint', note: 'A UI simulation only. No real bank account, transfer or financial transaction is connected.' },
    { id: 'kinvohub', label: 'KinvoHub student hub', project: 'kinvohub', note: 'A demo of the student workspace. The assistant here uses canned responses; the live KinvoHub product is separate.' },
    { id: 'duka', label: 'Duka storefront', project: 'duka', note: 'A simulated storefront. No order is placed, no payment is taken and no stock is changed.' },
  ];

  var active = null;

  function buildTabs() {
    tabsHost.innerHTML = '';
    DEMOS.forEach(function (d) {
      var b = el('button', 'pg-tab', d.label);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', 'false');
      b.setAttribute('data-demo', d.id);
      b.addEventListener('click', function () { open(d.id); });
      b.addEventListener('keydown', function (e) {
        var i = DEMOS.findIndex(function (x) { return x.id === d.id; });
        if (e.key === 'ArrowRight') { e.preventDefault(); open(DEMOS[(i + 1) % DEMOS.length].id); tabsHost.querySelectorAll('.pg-tab')[(i + 1) % DEMOS.length].focus(); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); var j = (i - 1 + DEMOS.length) % DEMOS.length; open(DEMOS[j].id); tabsHost.querySelectorAll('.pg-tab')[j].focus(); }
      });
      tabsHost.appendChild(b);
    });
  }

  function open(id) {
    var demo = DEMOS.find(function (d) { return d.id === id; }) || DEMOS[0];
    if (active === demo.id) return;
    active = demo.id;
    clearTimers();
    tabsHost.querySelectorAll('.pg-tab').forEach(function (b) {
      var on = b.getAttribute('data-demo') === demo.id;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
    });
    title.textContent = demo.label;
    link.href = '/project?id=' + demo.project;
    note.textContent = demo.note;
    clear(body);
    body.style.opacity = '0';
    if (demo.id === 'smarttank') smarttank();
    if (demo.id === 'pos') pos();
    if (demo.id === 'seepoint') seepoint();
    if (demo.id === 'kinvohub') kinvohub();
    if (demo.id === 'duka') duka();
    requestAnimationFrame(function () { body.style.opacity = '1'; });
    try { history.replaceState(null, '', '?demo=' + demo.id); } catch (e) {}
  }

  /* ================================================================
     SMARTTANK
     ================================================================ */
  function smarttank() {
    var state = { level: 72, temp: 26, live: false, alerts: [] };

    var grid = el('div', 'demo-grid');

    var left = el('div', 'demo-card');
    left.appendChild(el('h4', null, 'Tank A · Main reservoir'));
    var tankWrap = el('div', 'tank-wrap');
    var tank = el('div', 'tank');
    tank.setAttribute('role', 'img');
    tank.setAttribute('aria-label', 'Simulated water tank');
    var water = el('div', 'tank-water');
    tank.appendChild(water);
    var scale = el('div', 'tank-scale');
    ['100%', '75%', '50%', '25%', '0%'].forEach(function (v) { scale.appendChild(el('span', null, v)); });
    tank.appendChild(scale);
    tankWrap.appendChild(tank);
    var read = el('div', 'tank-read');
    var levelOut = el('span', null, '72');
    read.appendChild(levelOut);
    read.appendChild(el('span', null, '% full'));
    tankWrap.appendChild(read);
    left.appendChild(tankWrap);
    grid.appendChild(left);

    var right = el('div', 'demo-card');
    right.appendChild(el('h4', null, 'Live readings'));
    var stats = el('div', 'demo-stat-row');
    var levelStat = statCard('Level', '72%');
    var tempStat = statCard('Temperature', '26°C');
    var volumeStat = statCard('Volume', '3,600 L');
    stats.appendChild(levelStat.card); stats.appendChild(tempStat.card); stats.appendChild(volumeStat.card);
    right.appendChild(stats);

    var levelRange = range('Water level', 0, 100, state.level, '%');
    var tempRange = range('Temperature', 12, 45, state.temp, '°C');
    right.appendChild(levelRange.row);
    right.appendChild(tempRange.row);

    var actions = el('div', 'demo-actions');
    var draw = mini('Simulate draw (−8%)');
    var refill = mini('Refill (+15%)');
    var liveBtn = mini('Live sensor');
    liveBtn.setAttribute('aria-pressed', 'false');
    actions.appendChild(draw); actions.appendChild(refill); actions.appendChild(liveBtn);
    right.appendChild(actions);
    grid.appendChild(right);
    body.appendChild(grid);

    var alertCard = el('div', 'demo-card');
    alertCard.style.marginTop = '12px';
    alertCard.appendChild(el('h4', null, 'Alerts'));
    var alertHost = el('div', 'alerts');
    alertCard.appendChild(alertHost);
    body.appendChild(alertCard);

    function statCard(label, value) {
      var card = el('div', 'demo-stat');
      var b = el('b', null, value);
      card.appendChild(b);
      card.appendChild(el('span', null, label));
      return { card: card, value: b };
    }
    function range(label, min, max, value, unit) {
      var row = el('div', 'range-row');
      var lab = el('label');
      lab.appendChild(document.createTextNode(label));
      var out = el('b', null, value + unit);
      lab.appendChild(out);
      var input = el('input');
      input.type = 'range'; input.min = String(min); input.max = String(max); input.value = String(value);
      input.setAttribute('aria-label', label);
      row.appendChild(lab); row.appendChild(input);
      return { row: row, input: input, out: out };
    }
    function mini(text) { var b = el('button', 'mini-btn', text); b.type = 'button'; return b; }

    function statusFor(level) {
      if (level < 25) return { key: 'critical', label: 'Critical', cls: 'warn' };
      if (level < 45) return { key: 'low', label: 'Low', cls: 'warn' };
      if (level > 92) return { key: 'high', label: 'High', cls: 'ok' };
      return { key: 'normal', label: 'Normal', cls: 'ok' };
    }

    function addAlert(text, kind) {
      state.alerts.unshift({ text: text, kind: kind || '', time: new Date().toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' }) });
      state.alerts = state.alerts.slice(0, 8);
      renderAlerts();
    }
    function renderAlerts() {
      alertHost.innerHTML = '';
      if (!state.alerts.length) {
        alertHost.appendChild(el('div', 'alert-item', 'All systems normal. Simulate a drawdown to trigger an alert.'));
        return;
      }
      state.alerts.forEach(function (a) {
        var item = el('div', 'alert-item ' + a.kind);
        item.appendChild(el('i'));
        var span = el('span');
        var b = el('b', null, a.time + ' · ');
        span.appendChild(b);
        span.appendChild(document.createTextNode(a.text));
        item.appendChild(span);
        alertHost.appendChild(item);
      });
    }

    function paint() {
      var st = statusFor(state.level);
      water.style.height = state.level + '%';
      tank.className = 'tank ' + st.key;
      levelOut.textContent = String(Math.round(state.level));
      levelStat.value.textContent = Math.round(state.level) + '%';
      tempStat.value.textContent = Math.round(state.temp) + '°C';
      volumeStat.value.textContent = Math.round((state.level / 100) * 5000).toLocaleString('en-NG') + ' L';
      levelStat.card.className = 'demo-stat ' + (st.key === 'critical' || st.key === 'low' ? 'warn' : 'ok');
      tempStat.card.className = 'demo-stat ' + (state.temp > 33 ? 'warn' : '');
      levelRange.out.textContent = Math.round(state.level) + '%';
      tempRange.out.textContent = Math.round(state.temp) + '°C';
      levelRange.input.value = String(Math.round(state.level));
      tempRange.input.value = String(Math.round(state.temp));
    }

    levelRange.input.addEventListener('input', function () {
      state.level = Number(levelRange.input.value);
      paint();
      var st = statusFor(state.level);
      if (st.key !== 'normal') addAlert('Tank level is ' + st.label.toLowerCase() + ' at ' + Math.round(state.level) + '%.', st.cls);
    });
    tempRange.input.addEventListener('input', function () {
      state.temp = Number(tempRange.input.value);
      paint();
      if (state.temp > 33) addAlert('Temperature above threshold: ' + Math.round(state.temp) + '°C.', 'warn');
    });
    draw.addEventListener('click', function () {
      state.level = Math.max(0, state.level - 8);
      paint();
      addAlert('Drawdown simulated — level now ' + Math.round(state.level) + '%.', statusFor(state.level).cls);
    });
    refill.addEventListener('click', function () {
      state.level = Math.min(100, state.level + 15);
      paint();
      addAlert('Refill simulated — level now ' + Math.round(state.level) + '%.', '');
    });
    liveBtn.addEventListener('click', function () {
      state.live = !state.live;
      liveBtn.classList.toggle('on', state.live);
      liveBtn.setAttribute('aria-pressed', String(state.live));
      liveBtn.textContent = state.live ? 'Stop live sensor' : 'Live sensor';
      if (state.live) {
        addAlert('Live sensor simulation started.', '');
        later(function () {
          state.level = Math.max(6, Math.min(99, state.level + (Math.random() * 8 - 4)));
          state.temp = Math.max(18, Math.min(38, state.temp + (Math.random() * 2 - 1)));
          paint();
          if (Math.random() > 0.7) addAlert('Sensor tick: ' + Math.round(state.level) + '% · ' + Math.round(state.temp) + '°C.', '');
        }, 1300);
      } else {
        clearTimers();
        addAlert('Live sensor simulation stopped.', 'warn');
      }
    });

    paint();
    renderAlerts();
  }

  /* ================================================================
     POS
     ================================================================ */
  function pos() {
    var products = [
      { id: 'p1', name: 'Bottled water 75cl', price: 350, glyph: '💧' },
      { id: 'p2', name: 'Jollof rice plate', price: 2500, glyph: '🍚' },
      { id: 'p3', name: 'Chicken pie', price: 900, glyph: '🥟' },
      { id: 'p4', name: 'Sachet water (bag)', price: 500, glyph: '🧊' },
      { id: 'p5', name: 'Soft drink 50cl', price: 450, glyph: '🥤' },
      { id: 'p6', name: 'Bread loaf', price: 1200, glyph: '🍞' },
      { id: 'p7', name: 'Eggs (6)', price: 1500, glyph: '🥚' },
      { id: 'p8', name: 'Notebook', price: 800, glyph: '📒' },
    ];
    var cart = new Map();
    var txns = [];

    var grid = el('div', 'pos-layout');
    var left = el('div');
    left.appendChild(el('div', 'section-kicker', 'Catalogue'));
    var prodGrid = el('div', 'pos-products');
    prodGrid.style.marginTop = '10px';
    products.forEach(function (p) {
      var b = el('button', 'pos-item');
      b.type = 'button';
      b.setAttribute('aria-label', 'Add ' + p.name + ' to cart, ' + naira(p.price));
      b.appendChild(el('span', 'pi-glyph', p.glyph));
      b.appendChild(el('b', null, p.name));
      b.appendChild(el('span', null, naira(p.price)));
      b.addEventListener('click', function () {
        cart.set(p.id, (cart.get(p.id) || 0) + 1);
        paint();
      });
      prodGrid.appendChild(b);
    });
    left.appendChild(prodGrid);
    grid.appendChild(left);

    var cartEl = el('div', 'pos-cart');
    var head = el('div', 'pos-cart-head');
    head.appendChild(el('span', null, 'Current sale'));
    var countOut = el('span', null, '0 items');
    head.appendChild(countOut);
    cartEl.appendChild(head);
    var lines = el('div', 'pos-lines');
    cartEl.appendChild(lines);
    var totals = el('div', 'pos-totals');
    cartEl.appendChild(totals);
    grid.appendChild(cartEl);
    body.appendChild(grid);

    var receiptCard = el('div', 'demo-card');
    receiptCard.style.marginTop = '12px';
    receiptCard.appendChild(el('h4', null, 'Receipt'));
    var receipt = el('div', 'receipt', 'Complete a sale to generate a receipt.');
    receiptCard.appendChild(receipt);
    body.appendChild(receiptCard);

    var txnCard = el('div', 'demo-card');
    txnCard.style.marginTop = '12px';
    txnCard.appendChild(el('h4', null, 'Transaction history (this session)'));
    var txnList = el('div', 'txn-list', 'No sales yet.');
    txnCard.appendChild(txnList);
    body.appendChild(txnCard);

    function paint() {
      lines.innerHTML = '';
      var count = 0;
      var subtotal = 0;
      if (!cart.size) lines.appendChild(el('div', 'pos-empty', 'Cart is empty. Tap a product to add it.'));
      cart.forEach(function (qty, id) {
        var p = products.find(function (x) { return x.id === id; });
        if (!p) return;
        count += qty;
        subtotal += p.price * qty;
        var line = el('div', 'pos-line');
        line.appendChild(el('span', 'pl-name', p.name));
        var q = el('div', 'qty');
        var minus = el('button', null, '−');
        minus.type = 'button';
        minus.setAttribute('aria-label', 'Remove one ' + p.name);
        minus.addEventListener('click', function () {
          var n = (cart.get(id) || 0) - 1;
          if (n <= 0) cart.delete(id); else cart.set(id, n);
          paint();
        });
        var num = el('span', null, String(qty));
        var plus = el('button', null, '+');
        plus.type = 'button';
        plus.setAttribute('aria-label', 'Add one more ' + p.name);
        plus.addEventListener('click', function () { cart.set(id, (cart.get(id) || 0) + 1); paint(); });
        q.appendChild(minus); q.appendChild(num); q.appendChild(plus);
        line.appendChild(q);
        line.appendChild(el('span', 'pl-price', naira(p.price * qty)));
        lines.appendChild(line);
      });
      countOut.textContent = count + (count === 1 ? ' item' : ' items');
      var vat = subtotal * 0.075;
      var total = subtotal + vat;
      totals.innerHTML = '';
      [['Subtotal', naira(subtotal)], ['VAT 7.5%', naira(vat)]].forEach(function (row) {
        var r = el('div');
        r.appendChild(el('span', null, row[0]));
        r.appendChild(el('span', null, row[1]));
        totals.appendChild(r);
      });
      var grand = el('div', 'grand');
      grand.appendChild(el('span', null, 'Total'));
      grand.appendChild(el('span', null, naira(total)));
      totals.appendChild(grand);

      var checkout = el('button', 'btn btn-primary btn-sm', 'Charge ' + naira(total));
      checkout.type = 'button';
      checkout.disabled = !cart.size;
      checkout.style.width = '100%';
      checkout.style.marginTop = '10px';
      checkout.addEventListener('click', function () {
        if (!cart.size) return;
        var order = 'PZ-' + String(1000 + txns.length + 1);
        var linesText = '';
        cart.forEach(function (qty, id) {
          var p = products.find(function (x) { return x.id === id; });
          linesText += qty + ' × ' + p.name + '  ' + naira(p.price * qty) + '\n';
        });
        receipt.textContent =
          'PROMISE STORE · SIMULATED\n' + new Date().toLocaleString('en-NG') + '\nOrder ' + order + '\n' +
          '--------------------------------\n' + linesText + '--------------------------------\n' +
          'Subtotal  ' + naira(subtotal) + '\nVAT 7.5%  ' + naira(vat) + '\nTOTAL     ' + naira(total) + '\n\nPAID — simulation only';
        txns.unshift({ order: order, total: total, items: count, time: new Date().toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' }) });
        cart.clear();
        paint();
        txnList.innerHTML = '';
        txns.forEach(function (t) {
          var row = el('div', 'txn');
          row.appendChild(el('span', null, t.order + ' · ' + t.items + ' items'));
          row.appendChild(el('span', null, t.time + ' · ' + naira(t.total)));
          txnList.appendChild(row);
        });
        if (PZ && PZ.toast) PZ.toast('Sale simulated', order + ' · ' + naira(total), '✓');
      });
      totals.appendChild(checkout);
    }
    paint();
  }

  /* ================================================================
     SEEP OINT
     ================================================================ */
  function seepoint() {
    var state = {
      balance: 482500,
      safe: 356000,
      spend: [42000, 68000, 51000, 92000, 74000, 58000, 63000],
      history: [
        { label: 'Transfer to Ada O.', amount: -25000, when: 'Today · 09:14' },
        { label: 'Salary — Studio Kite', amount: 320000, when: 'Yesterday · 08:02' },
        { label: 'Airtime top-up', amount: -2000, when: 'Mon · 19:48' },
      ],
    };
    var grid = el('div', 'demo-grid');
    var left = el('div');
    left.style.display = 'grid';
    left.style.gap = '12px';

    var balance = el('div', 'bank-balance');
    balance.appendChild(el('div', 'bb-label', 'Everyday account · simulated'));
    var amount = el('div', 'bb-amount', naira(state.balance));
    balance.appendChild(amount);
    var safe = el('div', 'bb-safe');
    var safeLabel = el('span', null, 'Safe to spend today');
    var safeVal = el('b', null, naira(state.safe));
    safe.appendChild(safeLabel); safe.appendChild(safeVal);
    balance.appendChild(safe);
    left.appendChild(balance);

    var accounts = el('div', 'bank-accounts');
    [['Everyday', '0123456789 · GTB', state.balance], ['Savings', 'Goals · 12.4% p.a.', 185000]].forEach(function (a, i) {
      var row = el('div', 'bank-account');
      row.appendChild(el('span', 'ba-icon', i ? '◈' : '◉'));
      var mid = el('div');
      mid.appendChild(el('b', null, a[0]));
      mid.appendChild(el('small', null, a[1]));
      row.appendChild(mid);
      row.appendChild(el('span', 'amt', naira(a[2])));
      accounts.appendChild(row);
    });
    left.appendChild(accounts);

    var transfer = el('div', 'demo-card');
    transfer.appendChild(el('h4', null, 'Simulated transfer'));
    var form = el('form', 'bank-form');
    var recipient = el('select');
    recipient.setAttribute('aria-label', 'Recipient');
    ['Ada Obi — 0221 889 441', 'Studio Kite — 0102 553 920', 'Tunde A. — 0443 120 772'].forEach(function (r) {
      var o = el('option', null, r);
      form.appendChild(o);
      recipient.appendChild(o);
    });
    var amountInput = el('input');
    amountInput.type = 'number'; amountInput.min = '100'; amountInput.step = '100'; amountInput.placeholder = 'Amount (₦)'; amountInput.setAttribute('aria-label', 'Transfer amount');
    var go = el('button', 'mini-btn on', 'Send (simulated)');
    go.type = 'submit';
    var msg = el('p', 'muted', 'No money moves. This is a UI simulation.');
    msg.style.fontSize = '11px';
    form.appendChild(recipient); form.appendChild(amountInput); form.appendChild(go); form.appendChild(msg);
    transfer.appendChild(form);
    left.appendChild(transfer);
    grid.appendChild(left);

    var right = el('div');
    right.style.display = 'grid';
    right.style.gap = '12px';

    var chartCard = el('div', 'demo-card');
    chartCard.appendChild(el('h4', null, 'Monthly spending · simulated'));
    var chart = el('div', 'chart');
    state.spend.forEach(function (v, i) {
      var bar = el('div', 'bar');
      var fill = el('i');
      fill.style.height = Math.round((v / 100000) * 100) + '%';
      bar.appendChild(fill);
      bar.appendChild(el('span', null, ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'][i]));
      chart.appendChild(bar);
    });
    chartCard.appendChild(chart);
    right.appendChild(chartCard);

    var historyCard = el('div', 'demo-card');
    historyCard.appendChild(el('h4', null, 'Recent activity'));
    var hist = el('div', 'txn-list');
    hist.style.maxHeight = '200px';
    function paintHistory() {
      hist.innerHTML = '';
      state.history.forEach(function (t) {
        var row = el('div', 'txn');
        row.appendChild(el('span', null, t.label + ' · ' + t.when));
        var amt = el('span', null, (t.amount < 0 ? '−' : '+') + naira(Math.abs(t.amount)));
        amt.style.color = t.amount < 0 ? 'var(--muted)' : 'var(--ok)';
        row.appendChild(amt);
        hist.appendChild(row);
      });
    }
    paintHistory();
    historyCard.appendChild(hist);
    right.appendChild(historyCard);
    grid.appendChild(right);
    body.appendChild(grid);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var value = Number(amountInput.value);
      if (!value || value < 100) {
        msg.textContent = 'Enter an amount of at least ₦100.';
        msg.style.color = 'var(--danger)';
        return;
      }
      if (value > state.balance) {
        msg.textContent = 'Insufficient simulated balance.';
        msg.style.color = 'var(--danger)';
        return;
      }
      state.balance -= value;
      state.safe = Math.max(0, Math.round(state.balance * 0.74));
      amount.textContent = naira(state.balance);
      safeVal.textContent = naira(state.safe);
      state.history.unshift({ label: 'Transfer to ' + recipient.value.split(' —')[0], amount: -value, when: 'Just now' });
      paintHistory();
      amountInput.value = '';
      msg.textContent = 'Transfer simulated: ' + naira(value) + ' sent.';
      msg.style.color = 'var(--ok)';
      var spend = state.spend[state.spend.length - 1] + value;
      state.spend[state.spend.length - 1] = spend;
      chart.children[chart.children.length - 1].firstChild.style.height = Math.min(100, Math.round((spend / 100000) * 100)) + '%';
    });
  }

  /* ================================================================
     KINVOHUB
     ================================================================ */
  function kinvohub() {
    var defaultTasks = [
      { id: 't1', text: 'Submit CSC 402 assignment', done: true },
      { id: 't2', text: 'Read chapter 6 — Distributed systems', done: false },
      { id: 't3', text: 'Team standup · 4:00 PM', done: false },
      { id: 't4', text: 'Update project research notes', done: false },
    ];
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem('pz:kinvo-tasks') || 'null'); } catch (e) {}
    var tasks = Array.isArray(saved) ? saved : defaultTasks;

    var grid = el('div', 'hub-layout');
    var left = el('div');
    left.style.display = 'grid';
    left.style.gap = '12px';

    var taskCard = el('div', 'demo-card');
    taskCard.appendChild(el('h4', null, 'This week'));
    var progress = el('div', 'course');
    var top = el('div', 'c-top');
    var pctOut = el('span', null, '0%');
    top.appendChild(el('span', null, 'Task completion'));
    top.appendChild(pctOut);
    progress.appendChild(top);
    var bar = el('div', 'bar');
    var fill = el('i');
    bar.appendChild(fill);
    progress.appendChild(bar);
    taskCard.appendChild(progress);
    var taskList = el('div');
    taskList.style.marginTop = '10px';
    taskCard.appendChild(taskList);
    left.appendChild(taskCard);

    var courseCard = el('div', 'demo-card');
    courseCard.appendChild(el('h4', null, 'Courses'));
    [['Human–Computer Interaction', 68], ['Database Systems', 82], ['Data Structures', 45]].forEach(function (c) {
      var row = el('div', 'course');
      var ct = el('div', 'c-top');
      ct.appendChild(el('span', null, c[0]));
      ct.appendChild(el('small', null, c[1] + '%'));
      row.appendChild(ct);
      var b = el('div', 'bar');
      var i = el('i');
      i.style.width = c[1] + '%';
      b.appendChild(i);
      row.appendChild(b);
      courseCard.appendChild(row);
    });
    left.appendChild(courseCard);
    grid.appendChild(left);

    var right = el('div');
    right.style.display = 'grid';
    right.style.gap = '12px';

    var chatCard = el('div', 'demo-card');
    chatCard.appendChild(el('h4', null, 'Campus assistant · demo'));
    var chat = el('div', 'hub-chat');
    var log = el('div', 'hub-chat-log');
    log.setAttribute('aria-live', 'polite');
    var greeting = el('div', 'hub-msg bot', 'Hi — I am the KinvoHub demo assistant. Ask about your timetable, assignments or where a building is.');
    log.appendChild(greeting);
    chat.appendChild(log);
    var form = el('form');
    var input = el('input');
    input.placeholder = 'Ask the demo assistant…';
    input.setAttribute('aria-label', 'Ask the demo assistant');
    var send = el('button', null, 'Send');
    send.type = 'submit';
    form.appendChild(input); form.appendChild(send);
    chat.appendChild(form);
    chatCard.appendChild(chat);
    right.appendChild(chatCard);

    var notesCard = el('div', 'demo-card');
    notesCard.appendChild(el('h4', null, 'Research workspace'));
    var notes = el('textarea');
    notes.rows = 6;
    notes.placeholder = 'Notes stay in this browser (localStorage)…';
    notes.style.width = '100%';
    notes.style.border = '1px solid var(--line)';
    notes.style.borderRadius = '8px';
    notes.style.background = 'var(--bg)';
    notes.style.color = 'var(--ink)';
    notes.style.padding = '10px';
    notes.style.fontSize = '12px';
    notes.style.resize = 'vertical';
    notes.value = localStorage.getItem('pz:kinvo-notes') || '';
    notes.setAttribute('aria-label', 'Research notes');
    var saveState = el('p', 'muted', 'Saved locally');
    saveState.style.fontSize = '10px';
    var saveTimer = null;
    notes.addEventListener('input', function () {
      clearTimeout(saveTimer);
      saveState.textContent = 'Saving…';
      saveTimer = setTimeout(function () {
        try { localStorage.setItem('pz:kinvo-notes', notes.value); } catch (e) {}
        saveState.textContent = 'Saved locally · ' + new Date().toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' });
      }, 400);
    });
    notesCard.appendChild(notes);
    notesCard.appendChild(saveState);
    right.appendChild(notesCard);
    grid.appendChild(right);
    body.appendChild(grid);

    function paintTasks() {
      taskList.innerHTML = '';
      var done = 0;
      tasks.forEach(function (t) {
        var row = el('label', 'task' + (t.done ? ' done' : ''));
        var cb = el('input');
        cb.type = 'checkbox';
        cb.checked = Boolean(t.done);
        cb.addEventListener('change', function () {
          t.done = cb.checked;
          try { localStorage.setItem('pz:kinvo-tasks', JSON.stringify(tasks)); } catch (e) {}
          paintTasks();
        });
        row.appendChild(cb);
        row.appendChild(el('span', null, t.text));
        taskList.appendChild(row);
        if (t.done) done++;
      });
      var pct = Math.round((done / tasks.length) * 100);
      pctOut.textContent = pct + '%';
      fill.style.width = pct + '%';
      if (pct === 100 && PZ && PZ.toast) PZ.toast('Demo tasks complete', 'Everything checked off — for the simulation, at least.', '✓');
    }
    paintTasks();

    function reply(text) {
      var q = text.toLowerCase();
      if (/timetable|schedule|class/.test(q)) return 'Your next lecture is CSC 402 at 10:00 AM in Hall B. (Demo data.)';
      if (/assignment|deadline|due/.test(q)) return 'You have one assignment due this week: CSC 402, submitted already in this demo. Well done.';
      if (/library|building|where/.test(q)) return 'The library is opposite the main gate, second building on the left. (Demo data.)';
      if (/exam|test/.test(q)) return 'The demo timetable shows no exams this week. Check the noticeboard for the real schedule.';
      if (/hello|hi|hey/.test(q)) return 'Hey — ask me about your timetable, assignments, exams or where a building is.';
      return 'This demo assistant only knows timetable, assignment, exam and campus-location questions. The live KinvoHub product has its own assistant.';
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = input.value.trim();
      if (!text) return;
      input.value = '';
      var me = el('div', 'hub-msg me', text);
      log.appendChild(me);
      var typing = el('div', 'hub-msg bot', '…');
      log.appendChild(typing);
      log.scrollTop = log.scrollHeight;
      setTimeout(function () {
        typing.textContent = reply(text);
        log.scrollTop = log.scrollHeight;
      }, 650);
    });
  }

  /* ================================================================
     DUKA
     ================================================================ */
  function duka() {
    var products = [
      { id: 'd1', name: 'Lagos tote bag', price: 8500, cat: 'Bags', glyph: '👜' },
      { id: 'd2', name: 'Ankara cushion set', price: 12000, cat: 'Home', glyph: '🛋️' },
      { id: 'd3', name: 'Beaded necklace', price: 6500, cat: 'Jewellery', glyph: '📿' },
      { id: 'd4', name: 'Shea butter jar', price: 3200, cat: 'Beauty', glyph: '🫙' },
      { id: 'd5', name: 'Woven hat', price: 4500, cat: 'Bags', glyph: '👒' },
      { id: 'd6', name: 'Adire throw', price: 18000, cat: 'Home', glyph: '🧵' },
      { id: 'd7', name: 'Leather sandals', price: 14000, cat: 'Bags', glyph: '🩴' },
      { id: 'd8', name: 'Cocoa body oil', price: 5200, cat: 'Beauty', glyph: '🧴' },
    ];
    var cart = new Map();
    var query = '';
    var cat = 'All';

    var toolbar = el('div', 'store-toolbar');
    var search = el('input');
    search.type = 'search';
    search.placeholder = 'Search the storefront…';
    search.setAttribute('aria-label', 'Search products');
    search.addEventListener('input', function () { query = search.value.toLowerCase(); paint(); });
    var catSelect = el('select');
    catSelect.setAttribute('aria-label', 'Filter by category');
    ['All', 'Bags', 'Home', 'Jewellery', 'Beauty'].forEach(function (c) { catSelect.appendChild(el('option', null, c)); });
    catSelect.addEventListener('change', function () { cat = catSelect.value; paint(); });
    catSelect.style.border = '1px solid var(--line)';
    catSelect.style.borderRadius = '8px';
    catSelect.style.background = 'var(--bg)';
    catSelect.style.color = 'var(--ink)';
    catSelect.style.padding = '0 10px';
    catSelect.style.fontSize = '12px';
    toolbar.appendChild(search);
    toolbar.appendChild(catSelect);
    body.appendChild(toolbar);

    var grid = el('div', 'store-grid');
    body.appendChild(grid);

    var cartBox = el('div', 'store-cart');
    body.appendChild(cartBox);

    function paint() {
      grid.innerHTML = '';
      var list = products.filter(function (p) {
        return (cat === 'All' || p.cat === cat) && (!query || p.name.toLowerCase().indexOf(query) > -1);
      });
      if (!list.length) {
        grid.appendChild(el('div', 'empty-state', 'No products match that search.'));
      }
      list.forEach(function (p) {
        var card = el('div', 'store-item');
        var thumb = el('div', 'store-thumb', p.glyph);
        var info = el('div', 'store-info');
        info.appendChild(el('b', null, p.name));
        info.appendChild(el('span', null, naira(p.price)));
        var add = el('button', null, 'Add to bag');
        add.type = 'button';
        add.addEventListener('click', function () {
          cart.set(p.id, (cart.get(p.id) || 0) + 1);
          paintCart();
          if (PZ && PZ.toast) PZ.toast('Added to bag', p.name + ' · simulated', '+');
        });
        info.appendChild(add);
        card.appendChild(thumb); card.appendChild(info);
        grid.appendChild(card);
      });
      paintCart();
    }

    function paintCart() {
      cartBox.innerHTML = '';
      cartBox.appendChild(el('h4', null, 'Your bag · simulated'));
      var ul = el('ul');
      var total = 0;
      cart.forEach(function (qty, id) {
        var p = products.find(function (x) { return x.id === id; });
        total += p.price * qty;
        var li = el('li');
        li.appendChild(el('span', null, qty + ' × ' + p.name));
        li.appendChild(el('span', null, naira(p.price * qty)));
        ul.appendChild(li);
      });
      if (!cart.size) ul.appendChild(el('li', null, 'Your bag is empty.'));
      cartBox.appendChild(ul);
      var totalRow = el('div', 'total');
      totalRow.appendChild(el('span', null, 'Total'));
      totalRow.appendChild(el('span', null, naira(total)));
      cartBox.appendChild(totalRow);
      var checkout = el('button', 'mini-btn on', 'Checkout (simulated)');
      checkout.type = 'button';
      checkout.style.marginTop = '10px';
      checkout.disabled = !cart.size;
      checkout.addEventListener('click', function () {
        if (!cart.size) return;
        if (PZ && PZ.toast) PZ.toast('Order simulated', 'No payment was taken and nothing was ordered.', '✓');
        cart.clear();
        paintCart();
      });
      cartBox.appendChild(checkout);
    }

    paint();
  }

  buildTabs();
  var params = new URLSearchParams(location.search);
  open(params.get('demo') || 'smarttank');
})();
