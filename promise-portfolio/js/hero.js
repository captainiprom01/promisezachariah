/* Hero 3D scene — wireframe icosphere core, orbit rings with technology nodes, particle field.
   Hand-rolled 3D projection on a 2D canvas: no WebGL needed, ~0 dependencies, pauses off-screen. */
(function () {
  'use strict';
  var NODES = [ // label, ring index, starting angle
    ['React', 0, 0.2], ['Node.js', 0, 2.4], ['Figma', 1, 1.1], ['AI Prompts', 1, 3.9],
    ['Networking', 2, 0.6], ['CCTV', 2, 2.5], ['Photography', 2, 4.4]
  ];
  var RINGS = [{ r: 2.1, ax: 1.15, az: 0.25, sp: 0.22 }, { r: 2.75, ax: 0.5, az: -0.55, sp: -0.16 }, { r: 3.4, ax: 1.35, az: 0.9, sp: 0.11 }];

  function norm(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  function icosphere() {
    var t = (1 + Math.sqrt(5)) / 2;
    var v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
    var f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    var cache = {};
    function mid(a, b) {
      var k = a < b ? a + '_' + b : b + '_' + a; if (cache[k] !== undefined) return cache[k];
      v.push(norm([(v[a][0] + v[b][0]) / 2, (v[a][1] + v[b][1]) / 2, (v[a][2] + v[b][2]) / 2])); return (cache[k] = v.length - 1);
    }
    var f2 = []; f.forEach(function (t3) { var a = mid(t3[0], t3[1]), b = mid(t3[1], t3[2]), c = mid(t3[2], t3[0]); f2.push([t3[0], a, c], [t3[1], b, a], [t3[2], c, b], [a, b, c]); });
    var seen = {}, edges = [];
    f2.forEach(function (t3) { [[t3[0], t3[1]], [t3[1], t3[2]], [t3[2], t3[0]]].forEach(function (p) { var k = p[0] < p[1] ? p[0] + '_' + p[1] : p[1] + '_' + p[0]; if (!seen[k]) { seen[k] = 1; edges.push(p); } }); });
    return { v: v, e: edges };
  }
  var ICO = icosphere();

  function rot(p, ax, ay, az) {
    var x = p[0], y = p[1], z = p[2], c, s, t;
    if (ax) { c = Math.cos(ax); s = Math.sin(ax); t = y * c - z * s; z = y * s + z * c; y = t; }
    if (ay) { c = Math.cos(ay); s = Math.sin(ay); t = x * c + z * s; z = -x * s + z * c; x = t; }
    if (az) { c = Math.cos(az); s = Math.sin(az); t = x * c - y * s; y = x * s + y * c; x = t; }
    return [x, y, z];
  }
  function hex(h) { h = (h || '').trim().replace('#', ''); if (h.length !== 6) return [245, 185, 74]; return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }

  var S = null; // state of the running scene
  function init() {
    var cv = document.getElementById('hero-canvas') || document.getElementById('heroScene');
    if (!cv) { dispose(); return; }
    if (S && S.cv === cv) return;
    dispose();
    var ctx = cv.getContext && cv.getContext('2d'); if (!ctx) return;
    var hero = cv.parentNode, root = cv.closest('.hero') || hero, reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var st = { cv: cv, ctx: ctx, hero: hero, W: 0, H: 0, dpr: 1, cx: 0, cy: 0, sc: 1, mx: 0, my: 0, tx: 0, ty: 0, visible: true, raf: 0, t0: performance.now(), lastPaint: 0, parts: [], small: false, gold: hex(getComputedStyle(document.documentElement).getPropertyValue('--accent')) };
    S = st;
    function resize() {
      st.W = hero.clientWidth; st.H = hero.clientHeight; st.small = st.W < 760; st.dpr = Math.min(window.devicePixelRatio || 1, st.small ? 1.25 : 1.5);
      cv.width = Math.round(st.W * st.dpr); cv.height = Math.round(st.H * st.dpr); ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
      st.cx = st.small ? st.W * 0.80 : st.W * 0.74; st.cy = st.small ? st.H * 0.17 : st.H * 0.58; st.sc = st.small ? st.W * 0.07 : Math.min(st.W * 0.098, st.H * 0.14);
      var n = st.small ? 48 : 132; st.parts = [];
      for (var i = 0; i < n; i++) st.parts.push([(Math.random() - 0.5) * 16, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 12, Math.random()]);
      if (reduce) draw(3);
    }
    function proj(p) { var k = 7 / (7 - p[2]); return [st.cx + p[0] * st.sc * k, st.cy + p[1] * st.sc * k, k, p[2]]; }
    function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')'; }
    function draw(t) {
      var W = st.W, H = st.H, g = st.gold, ind = [129, 140, 248], fa = st.small ? 0.5 : 1;
      ctx.clearRect(0, 0, W, H);
      var gx = st.ty * 0.5 + Math.sin(t * 0.21) * 0.12, gy = st.tx * 0.7 + t * 0.16;
      // soft core glow
      var gl = ctx.createRadialGradient(st.cx, st.cy, 0, st.cx, st.cy, st.sc * 3.6);
      gl.addColorStop(0, rgba(ind, 0.20)); gl.addColorStop(0.45, rgba(ind, 0.06)); gl.addColorStop(1, rgba(ind, 0));
      ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
      // particles
      var i, p, q;
      for (i = 0; i < st.parts.length; i++) {
        p = st.parts[i]; var pp = rot([p[0], p[1] + Math.sin(t * 0.3 + p[3] * 9) * 0.15, p[2]], st.ty * 0.12, t * 0.025 + st.tx * 0.25, 0); q = proj(pp);
        var a = 0.18 + 0.5 * Math.max(0, Math.min(1, (pp[2] + 6) / 12)); ctx.fillStyle = p[3] > 0.82 ? rgba(g, a) : rgba([200, 210, 255], a * 0.8);
        var s = q[2] * (p[3] > 0.82 ? 1.8 : 1.1); ctx.fillRect(q[0], q[1], s, s);
      }
      // orbit rings
      RINGS.forEach(function (R, ri) {
        var prev = null;
        for (var j = 0; j <= 72; j++) {
          var ang = j / 72 * Math.PI * 2, pt = rot(rot([Math.cos(ang) * R.r, 0, Math.sin(ang) * R.r], R.ax, 0, R.az), gx, gy, 0), pr = proj(pt);
          if (prev) { ctx.strokeStyle = rgba(ri === 1 ? g : ind, fa * (0.10 + 0.32 * (pt[2] + R.r) / (2 * R.r))); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(pr[0], pr[1]); ctx.stroke(); }
          prev = pr;
        }
      });
      // core wireframe
      var vs = ICO.v.map(function (v) { var r = rot([v[0] * 1.2, v[1] * 1.2, v[2] * 1.2], gx * 1.0, gy * 1.4, 0); return proj(r); });
      ctx.lineWidth = 1;
      ICO.e.forEach(function (e) { var a = vs[e[0]], b = vs[e[1]], d = (a[3] + b[3]) / 2; ctx.strokeStyle = rgba(ind, fa * (0.07 + 0.30 * (d + 1.2) / 2.4)); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
      vs.forEach(function (v) { ctx.fillStyle = rgba([225, 230, 255], 0.25 + 0.5 * (v[3] + 1.2) / 2.4); ctx.fillRect(v[0] - 1, v[1] - 1, 2, 2); });
      // technology nodes (back to front)
      var pts = NODES.map(function (n) {
        var R = RINGS[n[1]], ang = n[2] + t * R.sp, pt = rot(rot([Math.cos(ang) * R.r, 0, Math.sin(ang) * R.r], R.ax, 0, R.az), gx, gy, 0); return { l: n[0], p: pt, q: proj(pt), r: R.r };
      }).sort(function (a, b) { return a.p[2] - b.p[2]; });
      var fs = st.small ? 10.5 : 12.5; ctx.font = '600 ' + fs + 'px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      pts.forEach(function (n) {
        var d = (n.p[2] + n.r) / (2 * n.r), a = 0.35 + 0.65 * d, x = n.q[0], y = n.q[1], w = ctx.measureText(n.l).width + 20, h = fs + 14;
        if (st.small) { ctx.fillStyle = rgba(g, a * 0.8); ctx.beginPath(); ctx.arc(x, y, 2 + 1.5 * d, 0, 6.2832); ctx.fill(); return; }
        ctx.fillStyle = rgba(g, a); ctx.beginPath(); ctx.arc(x, y - h * 0.9, 2.5 + 2 * d, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(11,15,26,' + (0.62 * a).toFixed(2) + ')'; ctx.strokeStyle = rgba(g, 0.5 * a);
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); else ctx.rect(x - w / 2, y - h / 2, w, h); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(243,243,246,' + a.toFixed(2) + ')'; ctx.fillText(n.l, x, y + 0.5);
      });
    }
    function frame(now) {
      st.raf = window.requestAnimationFrame(frame);
      if (document.hidden || !st.visible) return;
      var interval = st.small ? 50 : 33;
      if (now - st.lastPaint < interval) return;
      st.lastPaint = now;
      st.tx += (st.mx - st.tx) * 0.06; st.ty += (st.my - st.ty) * 0.06;
      var sy = window.scrollY, fade = Math.max(0, 1 - sy / (st.H * 0.85)); cv.style.opacity = fade; if (fade <= 0) return;
      draw((now - st.t0) / 1000);
    }
    function move(e) { var r = hero.getBoundingClientRect(); st.mx = ((e.clientX - r.left) / r.width - 0.5) * 2; st.my = ((e.clientY - r.top) / r.height - 0.5) * 2; }
    function accent() { st.gold = hex(getComputedStyle(document.documentElement).getPropertyValue('--accent')); if (reduce) draw(3); }
    st.io = new IntersectionObserver(function (es) { st.visible = es[0].isIntersecting; if (st.visible && hero.clientWidth && st.W !== hero.clientWidth) resize(); }, { threshold: 0 }); st.io.observe(hero);
    hero.addEventListener('pointermove', move); window.addEventListener('resize', resize); window.addEventListener('pz:settings', accent);
    st.portraitOff = initPortrait(root, reduce);
    st.off = function () { hero.removeEventListener('pointermove', move); window.removeEventListener('resize', resize); window.removeEventListener('pz:settings', accent); st.portraitOff && st.portraitOff(); st.io.disconnect(); };
    resize(); cv.classList.add('ready');
    if (!reduce) st.raf = window.requestAnimationFrame(frame);
  }
  function initPortrait(root, reduce) {
    var card = root.querySelector('[data-portrait-card]');
    if (!card || reduce) return;
    var target = { x: 0, y: 0 }, current = { x: 0, y: 0 }, frame = 0;
    function move(e) {
      var r = root.getBoundingClientRect();
      target.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      target.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
    }
    function leave() { target.x = 0; target.y = 0; }
    function loop() {
      current.x += (target.x - current.x) * 0.08;
      current.y += (target.y - current.y) * 0.08;
      card.style.setProperty('--portrait-x', current.x.toFixed(3));
      card.style.setProperty('--portrait-y', current.y.toFixed(3));
      frame = window.requestAnimationFrame(loop);
    }
    root.addEventListener('pointermove', move, { passive: true });
    root.addEventListener('pointerleave', leave, { passive: true });
    window.addEventListener('scroll', function () { card.style.setProperty('--portrait-scroll', Math.min(1, window.scrollY / Math.max(1, root.offsetHeight))); }, { passive: true });
    frame = window.requestAnimationFrame(loop);
    return function () { window.cancelAnimationFrame(frame); root.removeEventListener('pointermove', move); root.removeEventListener('pointerleave', leave); };
  }
  function dispose() { if (!S) return; window.cancelAnimationFrame(S.raf); S.off && S.off(); S = null; }
  window.pzHero = { init: init, dispose: dispose };
  init();
})();
