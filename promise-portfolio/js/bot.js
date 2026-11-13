/* Header bot — the 3D PZ bot from the main portfolio.
   Follows the pointer, blinks, reacts to scrolling with expressions, and talks in a speech bubble. */
(function () {
  'use strict';
  var cv = document.getElementById('bot');
  if (!cv) return;
  var box = cv.parentNode, anchor = cv.closest('.brand') || box, SIZE = 112;

  function init() {
    if (!window.THREE) return; // falls back to the "PZ" text if three.js is unavailable
    var T = window.THREE, R;
    try { R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch (e) { return; }
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    var sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 100);
    sc.add(new T.AmbientLight(0xffffff, 0.75));
    var dl = new T.DirectionalLight(0xffffff, 0.95); dl.position.set(2.5, 3, 4); sc.add(dl);
    function M(c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.4, metalness: 0.15 }, o || {})); }

    var bot = new T.Group(), head = new T.Group(); sc.add(bot); bot.add(head);
    var shell = new T.Mesh(new T.SphereGeometry(1.3, 36, 28), M(0xe3e8f7)); shell.scale.set(1.08, 0.9, 0.94); head.add(shell);
    var visor = new T.Mesh(new T.SphereGeometry(1, 36, 28), M(0x0b1226, { roughness: 0.15, metalness: 0.4 })); visor.scale.set(1.02, 0.7, 0.5); visor.position.set(0, 0.02, 0.82); head.add(visor);

    var eyeMat = M(0x34d399, { emissive: 0x10b981, emissiveIntensity: 1.1, roughness: 0.3 }), eg = new T.SphereGeometry(0.17, 20, 16);
    var eL = new T.Mesh(eg, eyeMat), eR = new T.Mesh(eg, eyeMat);
    eL.position.set(-0.45, 0.14, 1.27); eR.position.set(0.45, 0.14, 1.27); eL.scale.z = eR.scale.z = 0.55; head.add(eL); head.add(eR);

    var mouthMat = M(0x34d399, { emissive: 0x10b981, emissiveIntensity: 0.9, roughness: 0.3 });
    var mg = new T.Group(); mg.position.set(0, -0.12, 1.3); head.add(mg);
    var smile = new T.Mesh(new T.TorusGeometry(0.3, 0.045, 10, 28, Math.PI), mouthMat); smile.rotation.z = Math.PI; mg.add(smile);
    var ring = new T.Mesh(new T.TorusGeometry(0.13, 0.04, 10, 24), mouthMat); ring.position.set(0, -0.3, 1.3); ring.visible = false; head.add(ring);

    var ant = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.5, 10), M(0x9aa3b8)); ant.position.y = 1.45; head.add(ant);
    var tip = new T.Mesh(new T.SphereGeometry(0.13, 16, 12), M(0x6366f1, { emissive: 0x6366f1, emissiveIntensity: 0.9 })); tip.position.y = 1.78; head.add(tip);
    var earMats = [];
    [-1, 1].forEach(function (s) {
      var m = M(0xf5b94a, { metalness: 0.4 }); earMats.push(m);
      var ear = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.18, 20), m); ear.rotation.z = Math.PI / 2; ear.position.set(s * 1.42, 0, 0); head.add(ear);
    });
    // ears follow the site's accent colour
    function accent() {
      var c = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
      if (c) earMats.forEach(function (m) { m.color.set(c); });
    }
    accent();
    window.addEventListener('pz:settings', accent);

    // expressions: c = smile curve (-1 frown … 1 smile), o = mouth open, e = eye height, w = wink right eye
    var X = [
      { c: 1, o: 0, e: 1, w: 0 },      // 0 smile
      { c: 1, o: 0, e: 0.3, w: 0 },    // 1 happy eyes ^ ^
      { c: 1, o: 0, e: 1, w: 1 },      // 2 wink
      { c: 0.2, o: 1, e: 1.3, w: 0 },  // 3 wow
      { c: 0.5, o: 0, e: 0.85, w: 0 }, // 4 smirk
      { c: -0.5, o: 0, e: 0.9, w: 0 }  // 5 curious frown
    ];
    var ORDER = [0, 1, 2, 4, 5, 1, 0];
    var st = { c: 1, o: 0, e: 1, w: 0, tilt: 0 }, tg = { c: 1, o: 0, e: 1, w: 0, tilt: 0 };
    function set(i) { var x = X[i]; tg.c = x.c; tg.o = x.o; tg.e = x.e; tg.w = x.w; }

    // ---- framing: fit the whole bot (ears, antenna) inside the badge at any size ----
    var sphere = new T.Box3().setFromObject(head).getBoundingSphere(new T.Sphere());
    var focusY = sphere.center.y;
    function fit() {
      var w = box.clientWidth || SIZE;
      var h = box.clientHeight || SIZE;
      R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      R.setSize(w, h, false);
      var aspect = w / h || 1;
      var vFov = (cam.fov * Math.PI) / 180;
      var hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
      // Pull back far enough for the narrower of the two axes, plus a margin,
      // so head turns and the antenna can never leave the frame.
      var dist = Math.max(sphere.radius / Math.sin(vFov / 2), sphere.radius / Math.sin(hFov / 2)) * 1.16;
      cam.aspect = aspect;
      cam.position.set(0, focusY, dist);
      cam.lookAt(0, focusY, 0);
      cam.updateProjectionMatrix();
    }
    fit();
    if (window.ResizeObserver) new window.ResizeObserver(fit).observe(box);
    else window.addEventListener('resize', fit);

    var mx = 0, my = 0, lastY = window.scrollY, hold = 0, nextBlink = 1800, blinkAt = -1;
    window.addEventListener('pointermove', function (e) {
      var r = cv.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      mx = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.5)));
      my = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.5)));
    }, { passive: true });
    window.addEventListener('scroll', function () {
      var y = window.scrollY, dy = y - lastY, v = Math.abs(dy); lastY = y;
      var max = document.documentElement.scrollHeight - window.innerHeight, p = max > 0 ? y / max : 0;
      tg.tilt = Math.max(-0.35, Math.min(0.35, dy * 0.01));
      if (v > 80) { set(3); hold = Date.now() + 800; }
      else if (Date.now() > hold) set(ORDER[Math.min(ORDER.length - 1, Math.floor(p * ORDER.length))]);
    }, { passive: true });
    box.addEventListener('pointerenter', function () { set(1); hold = Date.now() + 1000; });

    function loop(k) {
      window.requestAnimationFrame(loop);
      if (document.hidden) return;
      var t = k / 1000;
      if (k > nextBlink) { blinkAt = k; nextBlink = k + 2800 + Math.random() * 2600; }
      var blinking = blinkAt > 0 && k - blinkAt < 130;
      ['c', 'o', 'e', 'w', 'tilt'].forEach(function (n) { st[n] += (tg[n] - st[n]) * 0.14; });
      tg.tilt *= 0.92;
      head.rotation.y += (mx * 0.8 - head.rotation.y) * 0.12;
      head.rotation.x += (my * 0.5 - head.rotation.x) * 0.12;
      head.rotation.z = st.tilt;
      bot.position.y = Math.sin(t * 2) * 0.05;
      var es = blinking ? 0.08 : st.e;
      eL.scale.y = es; eR.scale.y = st.w > 0.5 ? 0.08 : es;
      var open = st.o > 0.4;
      smile.visible = !open; ring.visible = open;
      var c = st.c; if (Math.abs(c) < 0.12) c = c < 0 ? -0.12 : 0.12;
      mg.scale.y = c; ring.scale.set(0.6 + st.o * 0.6, 0.6 + st.o * 0.6, 1);
      tip.material.emissiveIntensity = 0.7 + Math.sin(t * 4) * 0.3;
      R.render(sc, cam);
      if (!box.classList.contains('bot-ready')) box.classList.add('bot-ready');
    }
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); box.classList.remove('bot-ready'); });
    window.requestAnimationFrame(loop);
  }

  if (window.THREE) init();
  else {
    var s = document.createElement('script');
    s.src = '/assets/vendor/three.min.js';
    s.async = true;
    s.onload = init;
    document.head.appendChild(s);
  }

  /* speech bubbles */
  function say(text, ms) {
    var b = anchor; if (!b) return;
    var el = b.querySelector('.bot-say');
    if (!el) {
      el = document.createElement('span');
      el.className = 'bot-say';
      el.setAttribute('role', 'status');
      b.appendChild(el);
    }
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(say.t);
    say.t = setTimeout(function () { el.classList.remove('show'); }, ms || 4200);
  }
  var said = {}, reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    if (!sessionStorage.getItem('pz-hi')) {
      sessionStorage.setItem('pz-hi', '1');
      setTimeout(function () { say('Hi, I’m the PZ bot. Press Ctrl+K to jump anywhere.', 5200); }, reduce ? 800 : 3300);
    }
  } catch (e) { /* storage blocked */ }
  window.addEventListener('scroll', function () {
    var h = document.documentElement.scrollHeight - window.innerHeight; if (h < 400) return;
    var p = window.scrollY / h;
    if (p > 0.45 && !said.mid) { said.mid = 1; say('Enjoying the tour? Tap a card to open the full preview.'); }
    if (p > 0.96 && !said.end) { said.end = 1; say('That’s the end — say hello on the Contact page!'); }
  }, { passive: true });
})();
