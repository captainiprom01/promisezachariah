/* if the live API is down, slow or empty, show the content saved with the site */
(function () {
  var real = window.fetch.bind(window);
  window.fetch = function (url, opts) {
    var key = url === '/api/knowledge' ? 'process' : url === '/api/projects' ? 'projects' : null;
    if (!key || (opts && opts.method && opts.method !== 'GET')) return real(url, opts);
    var live = real(url, opts).then(function (r) {
      return r.clone().json().then(function (d) { if (!r.ok || !d[key] || !d[key].length) throw new Error('empty'); return r; });
    });
    var limit = new Promise(function (_, no) { setTimeout(no, 6000); });
    return Promise.race([live, limit]).catch(function () { return real('/data/portfolio.json'); });
  };
})();
/* ==========================================================================
   PROMISE ZACHARIAH — shared experience layer
   Nav, reveal, settings, terminal, command palette, PZ ASSISTANT, analytics.
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  var store = {
    get: function (k, d) {
      try { var v = localStorage.getItem('pz:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set: function (k, v) {
      try { localStorage.setItem('pz:' + k, JSON.stringify(v)); } catch (e) {}
    },
  };

  var settings = Object.assign(
    { theme: 'light', accent: 'mint', motion: reduceQuery ? 'off' : 'on', intensity: 'balanced', cursor: fine, sound: false },
    store.get('settings', {})
  );

  var themeToggle = null;

  function syncThemeToggle() {
    if (!themeToggle) return;
    var light = settings.theme === 'light';
    themeToggle.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
    themeToggle.setAttribute('title', light ? 'Switch to dark mode' : 'Switch to light mode');
    themeToggle.setAttribute('aria-pressed', String(!light));
    themeToggle.classList.toggle('is-dark', !light);
  }

  function buildThemeToggle() {
    var tools = $('.nav-tools');
    if (!tools || $('[data-theme-toggle]', tools)) return;
    themeToggle = document.createElement('button');
    themeToggle.className = 'icon-btn theme-toggle';
    themeToggle.type = 'button';
    themeToggle.setAttribute('data-theme-toggle', '');
    themeToggle.innerHTML = '<span class="theme-sun" aria-hidden="true">☼</span><span class="theme-moon" aria-hidden="true">☾</span>';
    themeToggle.addEventListener('click', function () {
      settings.theme = settings.theme === 'light' ? 'dark' : 'light';
      applySettings();
      syncDrawer();
      syncThemeToggle();
      blip(660);
    });
    var settingsButton = $('[data-open="settings"]', tools);
    tools.insertBefore(themeToggle, settingsButton || null);
    syncThemeToggle();
  }

  function applySettings() {
    var html = document.documentElement;
    html.setAttribute('data-theme', settings.theme);
    html.setAttribute('data-accent', settings.accent);
    html.setAttribute('data-motion', settings.motion);
    html.setAttribute('data-intensity', settings.intensity);
    html.classList.toggle('custom-cursor', Boolean(settings.cursor) && fine);
    store.set('settings', settings);
    syncThemeToggle();
    window.dispatchEvent(new CustomEvent('pz:settings', { detail: settings }));
  }
  applySettings();
  buildThemeToggle();

  var knowledge = null;
  var ready = fetch('/api/knowledge')
    .then(function (r) { return r.json(); })
    .then(function (d) { knowledge = d; return d; })
    .catch(function () { knowledge = { profile: {}, skills: [], services: [], caseStudies: [] }; return knowledge; });

  window.PZ = {
    settings: settings,
    applySettings: applySettings,
    get knowledge() { return knowledge; },
    ready: ready,
    store: store,
    toast: toast,
    openAssistant: function () { openAssistant(); },
    openTerminal: function () { openTerminal(); },
    track: track,
  };

  /* ---------------------------------------------------------------- */
  /* sound                                                            */
  /* ---------------------------------------------------------------- */
  var audio = null;
  function blip(freq) {
    if (!settings.sound) return;
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      var o = audio.createOscillator();
      var g = audio.createGain();
      o.type = 'sine';
      o.frequency.value = freq || 620;
      g.gain.setValueAtTime(0.035, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.11);
      o.connect(g);
      g.connect(audio.destination);
      o.start();
      o.stop(audio.currentTime + 0.12);
    } catch (e) {}
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('button, .btn, a')) blip(560 + Math.random() * 120);
  }, true);

  /* ---------------------------------------------------------------- */
  /* toast + achievements                                             */
  /* ---------------------------------------------------------------- */
  var stack = null;
  function toast(title, note, icon) {
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    var el = document.createElement('div');
    el.className = 'toast';
    var ti = document.createElement('span');
    ti.className = 'ti';
    ti.textContent = icon || '◆';
    var body = document.createElement('div');
    var b = document.createElement('b');
    b.textContent = title;
    body.appendChild(b);
    if (note) {
      var s = document.createElement('small');
      s.textContent = note;
      body.appendChild(s);
    }
    el.appendChild(ti);
    el.appendChild(body);
    stack.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('show'); });
    setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { el.remove(); }, 400);
    }, 4200);
  }

  var achievements = store.get('achievements', []);
  function unlock(id, title, note) {
    if (achievements.indexOf(id) > -1) return;
    achievements.push(id);
    store.set('achievements', achievements);
    toast(title, note || 'Achievement unlocked', '★');
  }

  /* ---------------------------------------------------------------- */
  /* nav, progress, reveal, counters                                  */
  /* ---------------------------------------------------------------- */
  var nav = $('#siteNav');
  var toggle = $('#navToggle');
  var links = $('#navLinks');
  var progress = $('#navProgress');

  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('menu-open', open);
    });
    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        links.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('menu-open');
      }
    });
  }

  function onScroll() {
    var y = window.scrollY;
    if (nav) nav.classList.toggle('scrolled', y > 24);
    if (progress) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + '%';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }) : null;

  function watchReveals(root) {
    $$('.reveal', root).forEach(function (el, i) {
      if (el.dataset.watched) return;
      el.dataset.watched = '1';
      el.style.transitionDelay = ((i % 5) * 60) + 'ms';
      if (io) io.observe(el); else el.classList.add('in');
    });
  }
  watchReveals();

  var counters = $$('[data-count]');
  if (counters.length) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        cio.unobserve(entry.target);
        var el = entry.target, target = Number(el.dataset.count) || 0, start = performance.now();
        if (settings.motion === 'off') { el.textContent = String(target); return; }
        (function tick(now) {
          var p = Math.min(1, (now - start) / 1100);
          el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(tick);
        })(start);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (c) { cio.observe(c); });
  }

  /* typewriter */
  var typed = $('#typed');
  if (typed) {
    var roles = [
      'a Full-Stack Developer',
      'a UI/UX Designer',
      'a Creative Technologist',
      'a Motion Graphics Designer',
      'an AI-Assisted Builder',
      'a Photographer & Filmmaker',
    ];
    var ri = 0, ci = roles[0].length, deleting = true;
    if (settings.motion === 'off') typed.textContent = roles[0];
    else {
      (function tickTyped() {
        if (!document.body.contains(typed)) return;
        var word = roles[ri];
        ci += deleting ? -1 : 1;
        typed.textContent = word.slice(0, ci);
        var delay = deleting ? 26 : 58;
        if (!deleting && ci >= word.length) { deleting = true; delay = 1700; }
        else if (deleting && ci <= 0) { deleting = false; ri = (ri + 1) % roles.length; delay = 300; }
        setTimeout(tickTyped, delay);
      })();
    }
  }

  /* tilt */
  if (fine) {
    var tiltEl = null;
    document.addEventListener('pointermove', function (e) {
      var card = e.target.closest && e.target.closest('[data-tilt]');
      if (tiltEl && tiltEl !== card) { tiltEl.style.transform = ''; tiltEl.style.removeProperty('--mx'); tiltEl.style.removeProperty('--my'); tiltEl = null; }
      if (!card || settings.motion === 'off') return;
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width;
      var y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      var amt = settings.intensity === 'subtle' ? 3 : settings.intensity === 'cinematic' ? 9 : 6;
      card.style.transform = 'perspective(1000px) rotateX(' + ((0.5 - y) * amt).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * (amt + 2)).toFixed(2) + 'deg) translateY(-2px)';
      tiltEl = card;
    }, { passive: true });
  }

  /* custom cursor */
  var ring = null, dot = null;
  if (fine && settings.cursor) {
    ring = document.createElement('div'); ring.className = 'cursor-ring'; ring.setAttribute('aria-hidden', 'true');
    dot = document.createElement('div'); dot.className = 'cursor-dot'; dot.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ring); document.body.appendChild(dot);
    var cx = window.innerWidth / 2, cy = window.innerHeight / 2, dx = cx, dy = cy;
    document.addEventListener('pointermove', function (e) {
      dx = e.clientX; dy = e.clientY;
      dot.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      dot.classList.add('on');
      ring.classList.add('on');
      var interactive = e.target.closest && e.target.closest('a, button, [role="button"], input, textarea, select, .chip');
      ring.classList.toggle('big', Boolean(interactive));
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', function () { ring.classList.remove('on'); dot.classList.remove('on'); });
    (function follow() {
      cx += (dx - cx) * 0.18; cy += (dy - cy) * 0.18;
      ring.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
      requestAnimationFrame(follow);
    })();
    window.addEventListener('pz:settings', function () {
      var on = settings.cursor && fine;
      ring.style.display = dot.style.display = on ? '' : 'none';
    });
  }

  /* copy buttons */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-copy]');
    if (!btn) return;
    var value = btn.getAttribute('data-copy');
    var done = function () { toast('Copied to clipboard', value.length > 38 ? value.slice(0, 38) + '…' : value, '⧉'); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(value).then(done, fallback);
    else fallback();
    function fallback() {
      var t = document.createElement('textarea');
      t.value = value; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); done(); } catch (err) { toast('Copy failed', 'Select the text manually', '!'); }
      t.remove();
    }
  });

  /* ---------------------------------------------------------------- */
  /* analytics (consent-gated)                                        */
  /* ---------------------------------------------------------------- */
  var consent = store.get('consent', null);
  var trackQueue = [];

  function track(event, data) {
    if (consent !== 'granted') return;
    var payload = Object.assign({ event: event, path: location.pathname, referrer: document.referrer || '' }, data || {});
    var body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      try { navigator.sendBeacon('/api/analytics/event', new Blob([body], { type: 'application/json' })); return; } catch (e) {}
    }
    fetch('/api/analytics/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function () {});
  }

  function consentBanner() {
    var el = document.createElement('div');
    el.className = 'consent';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Analytics consent');
    el.innerHTML =
      '<p>This site can collect privacy-conscious, aggregate stats — page views and which sections are read. No cookies, no personal data, no third-party trackers. <a href="/privacy">Details</a></p>' +
      '<div class="btn-row"><button class="btn btn-sm" data-consent="denied">Decline</button><button class="btn btn-primary btn-sm" data-consent="granted">Allow analytics</button></div>';
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('show'); });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-consent]');
      if (!b) return;
      consent = b.getAttribute('data-consent');
      store.set('consent', consent);
      el.classList.remove('show');
      setTimeout(function () { el.remove(); }, 250);
      if (consent === 'granted') { track('pageview'); flushSections(); }
    });
    return el;
  }

  if (consent === null) consentBanner();
  else if (consent === 'granted') track('pageview');

  var seenSections = {};
  function flushSections() {
    Object.keys(seenSections).forEach(function (id) { track('section', { section: id }); });
    seenSections = {};
  }
  if ('IntersectionObserver' in window) {
    var sio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        sio.unobserve(entry.target);
        if (!id) return;
        if (consent === 'granted') track('section', { section: id });
        else seenSections[id] = true;
      });
    }, { threshold: 0.35 });
    $$('main section[id]').forEach(function (s) { sio.observe(s); });
  }
  document.addEventListener('click', function (e) {
    var cta = e.target.closest && e.target.closest('[data-cta]');
    if (cta) track('cta', { section: cta.getAttribute('data-cta') });
  });

  /* ---------------------------------------------------------------- */
  /* lightbox                                                         */
  /* ---------------------------------------------------------------- */
  var lb = null, lbItems = [], lbIndex = 0;
  function buildLightbox() {
    lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Image preview');
    lb.innerHTML = '<button class="icon-btn lb-close" aria-label="Close preview">×</button><button class="icon-btn lb-nav prev" aria-label="Previous image">‹</button><img alt=""><div class="lb-cap"></div><button class="icon-btn lb-nav next" aria-label="Next image">›</button>';
    document.body.appendChild(lb);
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target.closest('.lb-close')) closeLb();
      if (e.target.closest('.prev')) stepLb(-1);
      if (e.target.closest('.next')) stepLb(1);
    });
  }
  function openLb(items, index) {
    if (!lb) buildLightbox();
    lbItems = items; lbIndex = index || 0;
    renderLb();
    lb.classList.add('open');
    document.body.classList.add('modal-open');
    $('.lb-close', lb).focus();
  }
  function renderLb() {
    var item = lbItems[lbIndex];
    if (!item) return;
    $('img', lb).src = item.src;
    $('img', lb).alt = item.title || 'Portfolio image';
    $('.lb-cap', lb).textContent = (item.title || '') + (lbItems.length > 1 ? '  ·  ' + (lbIndex + 1) + ' / ' + lbItems.length : '');
    lb.querySelector('.prev').style.display = lbItems.length > 1 ? '' : 'none';
    lb.querySelector('.next').style.display = lbItems.length > 1 ? '' : 'none';
  }
  function stepLb(d) { lbIndex = (lbIndex + d + lbItems.length) % lbItems.length; renderLb(); }
  function closeLb() { lb.classList.remove('open'); document.body.classList.remove('modal-open'); }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-lightbox]');
    if (!btn) return;
    var group = btn.getAttribute('data-lightbox');
    var items = $$('[data-lightbox="' + group + '"]').map(function (b) {
      return { src: b.getAttribute('data-src') || (b.querySelector('img') || {}).src, title: b.getAttribute('data-title') || '' };
    });
    openLb(items, items.findIndex(function (_, i) { return $$('[data-lightbox="' + group + '"]')[i] === btn; }));
  });
  document.addEventListener('keydown', function (e) {
    if (!lb || !lb.classList.contains('open')) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') stepLb(-1);
    if (e.key === 'ArrowRight') stepLb(1);
  });

  /* ---------------------------------------------------------------- */
  /* résumé preview + download                                        */
  /* ---------------------------------------------------------------- */
  var rv = null;
  var RESUME_PAGES = ['assets/resume-1.jpg', 'assets/resume-2.jpg'];
  function openResume() {
    if (!rv) {
      rv = document.createElement('div');
      rv.className = 'resume-viewer';
      rv.setAttribute('role', 'dialog');
      rv.setAttribute('aria-modal', 'true');
      rv.setAttribute('aria-label', 'Résumé preview');
      rv.innerHTML = '<div class="rv-bar"><b>Résumé · Promise Captain Zachariah</b><span class="rv-actions">' +
        '<a class="btn btn-primary" href="/assets/resume.pdf" download="Promise-Captain-Zachariah-CV.pdf">Download PDF ↓</a>' +
        '<button class="icon-btn rv-close" aria-label="Close preview">×</button></span></div>' +
        '<div class="rv-pages">' + RESUME_PAGES.map(function (src, i) { return '<img src="' + src + '" alt="Résumé page ' + (i + 1) + ' of ' + RESUME_PAGES.length + '">'; }).join('') + '</div>';
      document.body.appendChild(rv);
      rv.addEventListener('click', function (e) { if (e.target === rv || e.target.closest('.rv-close')) closeResume(); });
    }
    rv.classList.add('open');
    document.body.classList.add('modal-open');
    track('cta', { section: 'resume-preview' });
    $('.rv-close', rv).focus();
  }
  function closeResume() { if (rv) { rv.classList.remove('open'); document.body.classList.remove('modal-open'); } }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-resume]');
    if (!a) return;
    e.preventDefault();
    openResume();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && rv && rv.classList.contains('open')) closeResume(); });

  /* ---------------------------------------------------------------- */
  /* settings drawer                                                  */
  /* ---------------------------------------------------------------- */
  var drawer = null;
  var ACCENTS = [
    { id: 'mint', color: '#6ee7d0', label: 'Mint' },
    { id: 'violet', color: '#a99bff', label: 'Violet' },
    { id: 'amber', color: '#f5bd63', label: 'Amber' },
    { id: 'rose', color: '#ff9d9d', label: 'Rose' },
  ];

  function buildDrawer() {
    drawer = document.createElement('div');
    drawer.className = 'drawer-overlay';
    drawer.innerHTML =
      '<aside class="drawer" role="dialog" aria-modal="true" aria-label="Display settings">' +
        '<div class="drawer-head"><h3>Display settings</h3><button class="icon-btn" data-close-drawer aria-label="Close settings">×</button></div>' +
        '<p class="drawer-desc">Tune the experience. Preferences stay on this device.</p>' +
        '<div class="setting"><div class="setting-label"><div><b>Theme</b><small>Use the sun/moon button anytime</small></div></div><div class="seg" data-seg="theme"><button data-value="light">Light</button><button data-value="dark">Dark</button></div></div>' +
        '<div class="setting"><div class="setting-label"><div><b>Accent colour</b><small>Applies across every page</small></div></div><div class="swatches" data-swatches></div><div class="pop-indicator"><i aria-hidden="true"></i><span><b>Pop colour</b><small>Solid highlight for controls and details</small></span></div></div>' +
        '<div class="setting"><div class="setting-label"><div><b>Reduce motion</b><small>Calmer transitions and effects</small></div><button class="toggle" data-toggle="motion" aria-label="Reduce motion"></button></div></div>' +
        '<div class="setting"><div class="setting-label"><div><b>Animation intensity</b><small>How far cards and visuals move</small></div></div><div class="seg" data-seg="intensity"><button data-value="subtle">Subtle</button><button data-value="balanced">Balanced</button><button data-value="cinematic">Cinematic</button></div></div>' +
        '<div class="setting"><div class="setting-label"><div><b>Custom cursor</b><small>Desktop only</small></div><button class="toggle" data-toggle="cursor" aria-label="Custom cursor"></button></div></div>' +
        '<div class="setting"><div class="setting-label"><div><b>Interface sound</b><small>Short, quiet feedback</small></div><button class="toggle" data-toggle="sound" aria-label="Interface sound"></button></div></div>' +
        '<div class="setting"><div class="setting-label"><div><b>Reset preferences</b><small>Back to the defaults</small></div></div><button class="btn btn-sm btn-ghost" data-reset-settings>Reset</button></div>' +
      '</aside>';
    document.body.appendChild(drawer);
    ACCENTS.forEach(function (a) {
      var b = document.createElement('button');
      b.className = 'swatch';
      b.style.background = a.color;
      b.setAttribute('data-accent', a.id);
      b.setAttribute('aria-label', a.label + ' accent');
      $('[data-swatches]', drawer).appendChild(b);
    });
    drawer.addEventListener('click', function (e) {
      if (e.target === drawer || e.target.closest('[data-close-drawer]')) closeDrawer();
      var seg = e.target.closest('[data-seg] button');
      if (seg) {
        settings[seg.parentNode.getAttribute('data-seg')] = seg.getAttribute('data-value');
        applySettings(); syncDrawer(); blip(700);
      }
      var sw = e.target.closest('[data-accent]');
      if (sw) { settings.accent = sw.getAttribute('data-accent'); applySettings(); syncDrawer(); blip(760); }
      var tg = e.target.closest('[data-toggle]');
      if (tg) {
        var key = tg.getAttribute('data-toggle');
        settings[key] = key === 'motion' ? (settings.motion === 'on' ? 'off' : 'on') : !settings[key];
        applySettings(); syncDrawer();
        if (key === 'cursor') location.reload();
      }
      if (e.target.closest('[data-reset-settings]')) {
        settings = { theme: 'light', accent: 'mint', motion: reduceQuery ? 'off' : 'on', intensity: 'balanced', cursor: fine, sound: false };
        applySettings(); syncDrawer(); toast('Preferences reset', 'Back to the defaults', '↺');
      }
    });
    syncDrawer();
  }
  function syncDrawer() {
    if (!drawer) return;
    $$('[data-seg]', drawer).forEach(function (seg) {
      var key = seg.getAttribute('data-seg');
      $$('button', seg).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-value') === String(settings[key])); });
    });
    $$('[data-swatches] .swatch', drawer).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-accent') === settings.accent); });
    var mt = $('[data-toggle="motion"]', drawer); if (mt) { mt.classList.toggle('on', settings.motion === 'off'); mt.setAttribute('aria-pressed', String(settings.motion === 'off')); }
    var cu = $('[data-toggle="cursor"]', drawer); if (cu) { cu.classList.toggle('on', Boolean(settings.cursor)); cu.setAttribute('aria-pressed', String(Boolean(settings.cursor))); }
    var so = $('[data-toggle="sound"]', drawer); if (so) { so.classList.toggle('on', Boolean(settings.sound)); so.setAttribute('aria-pressed', String(Boolean(settings.sound))); }
  }
  function openDrawer() {
    if (!drawer) buildDrawer();
    drawer.classList.add('open');
    syncDrawer();
    $('[data-close-drawer]', drawer).focus();
  }
  function closeDrawer() { if (drawer) drawer.classList.remove('open'); }

  /* ---------------------------------------------------------------- */
  /* command palette                                                  */
  /* ---------------------------------------------------------------- */
  var palette = null;
  var actions = [
    { label: 'Home', desc: 'Introduction and overview', href: '/', icon: '⌂' },
    { label: 'About', desc: 'Story, timeline and philosophy', href: '/about', icon: '◐' },
    { label: 'Expertise', desc: 'Skills constellation', href: '/expertise', icon: '✦' },
    { label: 'Services', desc: 'What I build and design', href: '/services', icon: '◇' },
    { label: 'Projects', desc: 'Filter and search all work', href: '/projects', icon: '▦' },
    { label: 'Case Studies', desc: 'Deep dives into selected projects', href: '/case-studies', icon: '▤' },
    { label: 'Command Center', desc: 'What I am building and learning', href: '/command-center', icon: '◉' },
    { label: 'Playground', desc: 'Interactive, simulated demos', href: '/playground', icon: '▶' },
    { label: 'Contact', desc: 'Enquiry form and business card', href: '/contact', icon: '✉' },
    { label: "Open Promise's assistant", desc: 'Ask his secretary', action: function () { openAssistant(); }, icon: '✦' },
    { label: 'Open terminal', desc: 'Explore with commands', action: function () { openTerminal(); }, icon: '›_' },
    { label: 'Display settings', desc: 'Theme, accent and motion', action: function () { openDrawer(); }, icon: '⚙' },
    { label: 'View résumé', desc: 'Preview, then download', action: function () { openResume(); }, icon: '↓' },
    { label: 'GitHub profile', desc: 'github.com/captainiprom01', href: 'https://github.com/captainiprom01', external: true, icon: '⌥' },
  ];

  function buildPalette() {
    palette = document.createElement('div');
    palette.className = 'palette-overlay';
    palette.innerHTML =
      '<div class="palette" role="dialog" aria-modal="true" aria-label="Command menu">' +
        '<input type="search" placeholder="Jump to a page or run a command…" aria-label="Search commands" autocomplete="off">' +
        '<div class="palette-list" role="listbox" aria-label="Commands"></div>' +
      '</div>';
    document.body.appendChild(palette);
    var input = $('input', palette);
    var list = $('.palette-list', palette);
    var active = 0;

    function render(filter) {
      var q = (filter || '').toLowerCase().trim();
      var items = actions.filter(function (a) { return !q || (a.label + ' ' + a.desc).toLowerCase().includes(q); });
      list.innerHTML = '';
      if (!items.length) { list.innerHTML = '<p class="palette-empty">No command matches that.</p>'; return; }
      active = Math.min(active, items.length - 1);
      items.forEach(function (a, i) {
        var b = document.createElement('button');
        b.className = 'palette-item' + (i === active ? ' on' : '');
        b.setAttribute('role', 'option');
        var icon = document.createElement('span'); icon.className = 'pi'; icon.textContent = a.icon;
        var label = document.createElement('span'); label.textContent = a.label;
        var desc = document.createElement('span'); desc.className = 'pk'; desc.textContent = a.desc;
        b.appendChild(icon); b.appendChild(label); b.appendChild(desc);
        b.addEventListener('click', function () { run(a); });
        list.appendChild(b);
      });
      input.dataset.items = 'ready';
    }
    function run(a) {
      closePalette();
      if (a.action) return a.action();
      if (a.external) window.open(a.href, '_blank', 'noopener');
      else if (a.href && a.href.indexOf('#') > -1 && location.pathname === '/') {
        var el = document.querySelector(a.href.slice(a.href.indexOf('#')));
        if (el) el.scrollIntoView({ behavior: settings.motion === 'off' ? 'auto' : 'smooth' });
      } else location.href = a.href;
    }
    input.addEventListener('input', function () { active = 0; render(input.value); });
    input.addEventListener('keydown', function (e) {
      var items = $$('.palette-item', list);
      if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(items.length - 1, active + 1); render(input.value); }
      if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); render(input.value); }
      if (e.key === 'Enter') {
        e.preventDefault();
        var q = input.value.toLowerCase().trim();
        var filtered = actions.filter(function (a) { return !q || (a.label + ' ' + a.desc).toLowerCase().includes(q); });
        if (filtered[active]) run(filtered[active]);
      }
    });
    render('');
    palette.addEventListener('click', function (e) { if (e.target === palette) closePalette(); });
  }
  function openPalette() {
    if (!palette) buildPalette();
    palette.classList.add('open');
    document.body.classList.add('modal-open');
    var input = $('input', palette);
    input.value = '';
    $('.palette-list', palette).innerHTML = '';
    input.dispatchEvent(new Event('input'));
    setTimeout(function () { input.focus(); }, 60);
  }
  function closePalette() {
    if (!palette) return;
    palette.classList.remove('open');
    document.body.classList.remove('modal-open');
  }

  /* ---------------------------------------------------------------- */
  /* terminal                                                         */
  /* ---------------------------------------------------------------- */
  var term = null, termBody = null, termInput = null;
  var history = [], histIndex = 0;

  function buildTerminal() {
    term = document.createElement('div');
    term.className = 'terminal-overlay';
    term.innerHTML =
      '<div class="terminal" role="dialog" aria-modal="true" aria-label="Developer terminal">' +
        '<div class="term-bar"><i class="t-dot"></i><i class="t-dot"></i><i class="t-dot"></i><span>promise@portfolio — zsh</span><button class="close" aria-label="Close terminal">×</button></div>' +
        '<div class="term-body" tabindex="0"></div>' +
        '<form class="term-input-row"><label for="termInput">›</label><input id="termInput" autocomplete="off" spellcheck="false" aria-label="Terminal command" placeholder="type help"></form>' +
        '<div class="term-hint">Try: help · projects · skills · whoami · sudo</div>' +
      '</div>';
    document.body.appendChild(term);
    termBody = $('.term-body', term);
    termInput = $('#termInput', term);
    term.addEventListener('click', function (e) {
      if (e.target === term || e.target.closest('.close')) closeTerminal();
      else if (!e.target.closest('a')) termInput.focus();
    });
    $('form', term).addEventListener('submit', function (e) {
      e.preventDefault();
      var value = termInput.value.trim();
      termInput.value = '';
      if (!value) return;
      history.push(value); histIndex = history.length;
      print('promise@portfolio ~ % ' + value, 'cmd');
      runCommand(value);
      termBody.scrollTop = termBody.scrollHeight;
    });
    termInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp') { e.preventDefault(); if (histIndex > 0) termInput.value = history[--histIndex] || ''; }
      if (e.key === 'ArrowDown') { e.preventDefault(); histIndex = Math.min(history.length, histIndex + 1); termInput.value = history[histIndex] || ''; }
      if (e.key === 'Tab') {
        e.preventDefault();
        var v = termInput.value.toLowerCase();
        var match = COMMANDS.concat(Object.keys(SECRETS)).find(function (c) { return c.indexOf(v) === 0 && c !== v; });
        if (match) termInput.value = match;
      }
    });
  }

  function print(text, cls) {
    var line = document.createElement('div');
    line.className = 'term-line' + (cls ? ' ' + cls : '');
    line.textContent = text;
    termBody.appendChild(line);
    termBody.scrollTop = termBody.scrollHeight;
  }
  function printNode(node) { termBody.appendChild(node); termBody.scrollTop = termBody.scrollHeight; }
  function link(label, href) {
    var a = document.createElement('a');
    a.href = href; a.textContent = label;
    if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    return a;
  }

  var COMMANDS = ['help', 'about', 'projects', 'skills', 'services', 'experience', 'contact', 'resume', 'github', 'clear', 'date', 'whoami', 'ls', 'neofetch', 'theme', 'goto', 'open', 'playground', 'assistant', 'achievements', 'sudo', 'secret'];
  var SECRETS = {
    matrix: function () {
      print('Wake up, Neo… the portfolio has you.', 'ok');
      print('There is no spoon. There is only a verified knowledge base.');
      unlock('matrix', 'Red pill accepted', 'You found the matrix command');
    },
    build: function () {
      print('Boot sequence: design → build → test → ship', 'ok');
      print('No dead buttons were shipped in the making of this portfolio.');
      unlock('build', 'Ship it', 'You ran the build sequence');
    },
    '42': function () { print('42 — the answer, but not to this question.', 'dim'); },
  };

  function runCommand(raw) {
    var parts = raw.trim().split(/\s+/);
    var cmd = parts[0].toLowerCase();
    var arg = parts.slice(1).join(' ');

    if (SECRETS[cmd]) { SECRETS[cmd](); return; }

    switch (cmd) {
      case 'help':
        print('Available commands:', 'ok');
        [['about', 'who Promise is'], ['projects', 'selected work'], ['skills', 'skill areas and tools'], ['services', 'what he offers'], ['experience', 'how he works'], ['contact', 'email, WhatsApp, socials'], ['resume', 'download the CV'], ['github', 'GitHub profile and repos'], ['playground', 'open the demos'], ['goto <page>', 'navigate the site'], ['theme dark|light', 'switch the theme'], ['date', 'current date and time'], ['whoami', 'you, apparently'], ['ls', 'list site routes'], ['neofetch', 'system summary'], ['clear', 'clear the screen']].forEach(function (row) {
          var line = document.createElement('div');
          line.className = 'term-line';
          var k = document.createElement('span'); k.className = 't-key'; k.textContent = row[0].padEnd(18, ' ');
          line.appendChild(k);
          line.appendChild(document.createTextNode(row[1]));
          printNode(line);
        });
        print('Hidden commands exist. Keep looking.', 'dim');
        unlock('terminal', 'Terminal explorer', 'You opened the developer terminal');
        break;
      case 'about':
        print(knowledge ? knowledge.profile.name + ' — ' + knowledge.profile.role : 'Loading knowledge…');
        print(knowledge ? knowledge.profile.intro : '');
        break;
      case 'projects':
        ready.then(function (k) {
          fetch('/api/projects').then(function (r) { return r.json(); }).then(function (d) {
            (d.projects || []).forEach(function (p) {
              var line = document.createElement('div');
              line.className = 'term-line';
              line.appendChild(document.createTextNode('• ' + p.title + ' — '));
              line.appendChild(link('/project?id=' + p.id, '/project?id=' + p.id));
              line.appendChild(document.createTextNode('  [' + p.status + ']'));
              printNode(line);
            });
            print('Open /projects to filter and search them.', 'dim');
          }).catch(function () { print('Project data is unavailable right now.', 'err'); });
        });
        break;
      case 'skills':
        ready.then(function (k) {
          (k.skills || []).forEach(function (s) { print('✦ ' + s.name + (s.status ? ' (' + s.status + ')' : '') + ' — ' + (s.tools || []).slice(0, 6).join(', ')); });
        });
        break;
      case 'services':
        ready.then(function (k) {
          (k.services || []).forEach(function (s) { print('◆ ' + s.title + ' — ' + s.blurb); });
        });
        break;
      case 'experience':
        ready.then(function (k) {
          (k.process || []).forEach(function (p) { print(p.step + '  ' + p.title + ' — ' + p.body); });
        });
        break;
      case 'contact':
        ready.then(function (k) {
          print('email    ' + k.profile.email);
          print('whatsapp ' + k.profile.whatsapp);
          print('github   ' + k.profile.github);
          print('linkedin ' + k.profile.linkedin);
          print('Or use /contact for the project enquiry form.', 'dim');
        });
        break;
      case 'resume':
        print('Opening the résumé preview…', 'ok');
        openResume();
        break;
      case 'github':
        print('github.com/captainiprom01', 'ok');
        window.open('https://github.com/captainiprom01', '_blank', 'noopener');
        break;
      case 'playground':
        location.href = '/playground';
        break;
      case 'assistant':
        closeTerminal();
        openAssistant();
        break;
      case 'clear':
        termBody.innerHTML = '';
        break;
      case 'date':
        print(new Date().toString());
        break;
      case 'whoami':
        print('visitor — curious enough to open a terminal. Good sign.');
        break;
      case 'ls':
        ['about', 'expertise', 'services', 'projects', 'case-studies', 'playground', 'contact', 'admin'].forEach(function (r) { print(r + '/'); });
        break;
      case 'neofetch':
        print('        ▄▄▄▄▄        promise@portfolio', 'ok');
        print('      ▄█████▄▄      ─────────────────');
        print('     ███   ▀███     OS: PromiseOS 2.0');
        print('    ██   ▄   ██     Host: Abuja, Nigeria');
        print('    ██  ▀▀▀  ██     Shell: zsh (simulated)');
        print('     ███▄▄▄███      Stack: React · Next.js · Node.js · PostgreSQL');
        print('      ▀█████▀       Design: Figma · Adobe XD');
        print('                    Uptime: always building');
        break;
      case 'theme':
        if (arg === 'dark' || arg === 'light') { settings.theme = arg; applySettings(); syncDrawer(); print('Theme set to ' + arg + '.', 'ok'); }
        else print('Usage: theme dark | theme light', 'err');
        break;
      case 'goto':
      case 'open': {
        var targets = { home: '/', about: '/about', expertise: '/expertise', skills: '/expertise', services: '/services', projects: '/projects', work: '/projects', cases: '/case-studies', 'command-center': '/command-center', command: '/command-center', contact: '/contact', playground: '/playground', admin: '/admin', privacy: '/privacy' };
        var dest = targets[(arg || '').toLowerCase()];
        if (dest) { print('Navigating to ' + dest + '…', 'ok'); setTimeout(function () { location.href = dest; }, 220); }
        else print('Unknown destination. Try: ' + Object.keys(targets).join(', '), 'err');
        break;
      }
      case 'achievements': {
        var list = store.get('achievements', []);
        print(list.length ? 'Unlocked: ' + list.join(', ') : 'No achievements yet. Explore a little.', 'ok');
        break;
      }
      case 'sudo':
        if (/sandwich/.test(arg)) { print('Okay. 🥪 (You had to try.)', 'ok'); unlock('sandwich', 'sudo make me a sandwich', 'Classic'); }
        else if (/rm -rf/.test(arg)) print('Nice try. This portfolio has backups.', 'err');
        else print('sudo: permission denied. The owner is the only admin.', 'err');
        break;
      case 'secret':
        print('Psst — try: matrix, build, 42, or the Konami code.', 'dim');
        break;
      case '':
        break;
      default: {
        var suggestion = COMMANDS.find(function (c) { return c.indexOf(cmd.slice(0, 2)) === 0 || cmd.indexOf(c) === 0; });
        print('command not found: ' + cmd + (suggestion ? ' — did you mean "' + suggestion + '"?' : ' — type help'), 'err');
      }
    }
  }

  function openTerminal() {
    if (!term) buildTerminal();
    term.classList.add('open');
    document.body.classList.add('modal-open');
    if (!termBody.dataset.booted) {
      termBody.dataset.booted = '1';
      print('Promise Portfolio Shell — v2.0', 'ok');
      print('Type "help" for commands. This terminal reads real portfolio data.', 'dim');
      print('');
    }
    setTimeout(function () { termInput.focus(); }, 80);
    unlock('terminal', 'Terminal explorer', 'You opened the developer terminal');
  }
  function closeTerminal() {
    if (!term) return;
    term.classList.remove('open');
    document.body.classList.remove('modal-open');
  }

  /* ---------------------------------------------------------------- */
  /* ASK PROMISE assistant                                            */
  /* ---------------------------------------------------------------- */
  var assistant = null, aLaunch = null, aBody = null, aInput = null, aSend = null, aRequest = null, aFocusReturn = null;
  var chat = [];
  try { chat = JSON.parse(sessionStorage.getItem('pz:chat:v2') || '[]'); } catch (e) { chat = []; }

  function saveChat() {
    try { sessionStorage.setItem('pz:chat:v2', JSON.stringify(chat.slice(-24))); } catch (e) {}
  }

  function buildAssistant() {
    var launch = document.createElement('button');
    launch.className = 'assistant-launch';
    launch.id = 'assistantLaunch';
    launch.setAttribute('aria-label', "Promise's assistant — open the secretary chat");
    launch.setAttribute('aria-controls', 'promiseAssistant');
    launch.setAttribute('aria-expanded', 'false');
    launch.innerHTML = '<img class="a-dot a-dp" src="/assets/cip-photo.jpg" alt="" aria-hidden="true"><span>Ask his assistant</span><span class="a-ping"></span>';
    launch.addEventListener('click', function () { openAssistant(); });
    document.body.appendChild(launch);
    aLaunch = launch;

    assistant = document.createElement('section');
    assistant.className = 'assistant';
    assistant.id = 'promiseAssistant';
    assistant.setAttribute('role', 'dialog');
    assistant.setAttribute('aria-modal', 'true');
    assistant.setAttribute('aria-labelledby', 'assistantTitle');
    assistant.setAttribute('aria-hidden', 'true');
    assistant.setAttribute('aria-label', "Promise's assistant — personal secretary");
    assistant.innerHTML =
      '<div class="a-head"><img class="a-avatar a-dp" src="/assets/cip-photo.jpg" alt="" aria-hidden="true"><div><b id="assistantTitle">PZ ASSISTANT</b><small><i></i> Promise\'s personal secretary</small></div><button class="icon-btn close" type="button" aria-label="Close assistant">×</button></div>' +
      '<div class="a-body" role="log" aria-live="polite" aria-relevant="additions text"></div>' +
      '<div class="a-note">Promise\'s secretary — I answer only from his verified portfolio, and I pass anything else on to him.</div>' +
      '<form class="a-form"><textarea rows="1" placeholder="Ask about his work, availability, services…" aria-label="Your question" maxlength="600"></textarea><button class="a-send" type="submit" aria-label="Send question"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12h15M13 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>';
    document.body.appendChild(assistant);
    aBody = $('.a-body', assistant);
    aInput = $('textarea', assistant);
    aSend = $('.a-send', assistant);

    $('.close', assistant).addEventListener('click', closeAssistant);
    assistant.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); closeAssistant(); return; }
      if (e.key !== 'Tab') return;
      var focusable = Array.prototype.slice.call(assistant.querySelectorAll('button:not([disabled]), textarea:not([disabled]), a[href]'));
      if (!focusable.length) return;
      var first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    aInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitAssistant(); }
    });
    aInput.addEventListener('input', function () {
      aInput.style.height = 'auto';
      aInput.style.height = Math.min(110, aInput.scrollHeight) + 'px';
    });
    $('.a-form', assistant).addEventListener('submit', function (e) { e.preventDefault(); submitAssistant(); });

    if (!chat.length) {
      chat.push({ role: 'assistant', content: 'Hello — I\'m Promise\'s personal assistant. Think of me as his secretary: I handle questions about his work, skills, availability and services, and I can point you to the enquiry form if you\'d like him to follow up. What can I help you with?' });
      saveChat();
    }
    renderChat();
  }

  function renderChat() {
    aBody.innerHTML = '';
    chat.forEach(function (m) {
      var el = document.createElement('div');
      el.className = 'a-msg ' + (m.role === 'assistant' ? 'bot' : 'user');
      appendRichText(el, m.content);
      if (m.mode === 'knowledge') {
        var tag = document.createElement('span');
        tag.className = 'a-tag';
        tag.textContent = 'Knowledge mode · answering from portfolio content';
        el.appendChild(tag);
      }
      aBody.appendChild(el);
    });
    if (chat.length < 3) {
      var wrap = document.createElement('div');
      wrap.className = 'a-suggest';
      (knowledge && knowledge.assistant ? knowledge.assistant.suggestions : ['Who is Promise Captain Zachariah?', 'Show me his best projects', 'What technologies does he use?', 'How can I contact him?']).forEach(function (q) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = q;
        b.addEventListener('click', function () { aInput.value = q; submitAssistant(); });
        wrap.appendChild(b);
      });
      aBody.appendChild(wrap);
    }
    aBody.scrollTop = aBody.scrollHeight;
  }

  function appendRichText(el, text) {
    var re = /(https?:\/\/[^\s]+|\/[\w-]+(?:\.html)?(?:#[\w-]+)?|[\w.+-]+@[\w.-]+\.[a-z]{2,})/gi;
    var last = 0, m;
    String(text || '').replace(/\r/g, '').split(/(\n)/).forEach(function (chunk) {
      if (chunk === '\n') { el.appendChild(document.createElement('br')); return; }
      re.lastIndex = 0;
      last = 0;
      while ((m = re.exec(chunk))) {
        if (m.index > last) el.appendChild(document.createTextNode(chunk.slice(last, m.index)));
        var token = m[0];
        var href = token.indexOf('@') > -1 && !/^https?:/.test(token) ? 'mailto:' + token : token;
        if (/^\/[\w-]/.test(token) && token.indexOf('.html') === -1 && !/#/.test(token)) href = token;
        var a = document.createElement('a');
        a.href = href;
        a.textContent = token;
        if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        el.appendChild(a);
        last = m.index + token.length;
      }
      if (last < chunk.length) el.appendChild(document.createTextNode(chunk.slice(last)));
    });
  }

  function openAssistant() {
    if (!assistant) buildAssistant();
    aFocusReturn = document.activeElement;
    assistant.classList.add('open');
    assistant.setAttribute('aria-hidden', 'false');
    if (aLaunch) { aLaunch.style.display = 'none'; aLaunch.setAttribute('aria-expanded', 'true'); }
    setTimeout(function () { aInput.focus(); }, 120);
    track('assistant', { section: 'open' });
  }
  function closeAssistant() {
    if (!assistant) return;
    assistant.classList.remove('open');
    assistant.setAttribute('aria-hidden', 'true');
    if (aLaunch) { aLaunch.style.display = ''; aLaunch.setAttribute('aria-expanded', 'false'); }
    if (aFocusReturn && typeof aFocusReturn.focus === 'function') aFocusReturn.focus();
  }

  function submitAssistant() {
    var text = aInput.value.trim().slice(0, 600);
    if (!text || aSend.disabled) return;
    aInput.value = '';
    aInput.style.height = 'auto';
    chat.push({ role: 'user', content: text });
    saveChat();
    renderChat();

    var typing = document.createElement('div');
    typing.className = 'a-msg bot a-typing';
    typing.setAttribute('role', 'status');
    typing.innerHTML = '<span class="sr-only">Assistant is thinking</span><i aria-hidden="true"></i><i aria-hidden="true"></i><i aria-hidden="true"></i>';
    aBody.appendChild(typing);
    aBody.scrollTop = aBody.scrollHeight;
    aSend.disabled = true;
    aInput.disabled = true;
    assistant.setAttribute('aria-busy', 'true');

    var historyPayload = chat.slice(-7, -1).map(function (m) { return { role: m.role, content: m.content }; });
    aRequest = window.AbortController ? new AbortController() : null;
    var timeout = setTimeout(function () { if (aRequest) aRequest.abort(); }, 22000);
    fetch('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ message: text, history: historyPayload }),
      signal: aRequest ? aRequest.signal : undefined,
    })
      .then(function (r) {
        return r.text().then(function (raw) {
          var d;
          try { d = JSON.parse(raw); }
          catch (e) {
            throw new Error(r.status === 404
              ? 'The assistant is not connected on this deployment yet.'
              : 'The assistant returned an invalid response.');
          }
          return { ok: r.ok, d: d };
        });
      })
      .then(function (res) {
        typing.remove();
        if (!res.ok || !res.d.ok) throw new Error((res.d && res.d.error) || 'The assistant could not answer right now.');
        chat.push({ role: 'assistant', content: res.d.reply, mode: res.d.mode });
        saveChat();
        renderChat();
        blip(820);
      })
      .catch(function (err) {
        typing.remove();
        var message = err.name === 'AbortError' ? 'The assistant took too long to respond.' : (err.message || 'The assistant could not answer right now.');
        chat.push({ role: 'assistant', content: message + ' You can email promisecaptainzachariah@gmail.com or use /contact.' });
        saveChat();
        renderChat();
      })
      .finally(function () {
        clearTimeout(timeout);
        aRequest = null;
        aSend.disabled = false;
        aInput.disabled = false;
        assistant.setAttribute('aria-busy', 'false');
        if (assistant.classList.contains('open')) aInput.focus();
        else if (aLaunch) aLaunch.focus();
      });
  }

  // Build the launcher (and greeting state) on every page load.
  buildAssistant();

  /* ---------------------------------------------------------------- */
  /* source protection (deterrent, not real concealment)              */
  /* ---------------------------------------------------------------- */
  if (!/^\/admin/.test(location.pathname)) {
    document.addEventListener('contextmenu', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('input, textarea, [contenteditable="true"]')) return;
      e.preventDefault();
      toast('Right-click is off', 'Ask the assistant instead — or use the contact page.', '⛔');
    });
    document.addEventListener('keydown', function (e) {
      var k = (e.key || '').toLowerCase();
      var mod = e.ctrlKey || e.metaKey;
      var blocked =
        k === 'f12' ||
        (mod && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) ||
        (mod && (k === 'u' || k === 's'));
      if (!blocked) return;
      e.preventDefault();
      toast('Locked', 'The code behind this site is not available here.', '⛔');
    });
    document.addEventListener('dragstart', function (e) {
      if (e.target && e.target.tagName === 'IMG') e.preventDefault();
    });
  }

  /* ---------------------------------------------------------------- */
  /* keyboard shortcuts, easter eggs                                  */
  /* ---------------------------------------------------------------- */
  var konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var seq = 0;
  document.addEventListener('keydown', function (e) {
    var typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    var mod = e.ctrlKey || e.metaKey;

    if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return; }
    if (mod && (e.key === '`' || e.key === '~')) { e.preventDefault(); openTerminal(); return; }
    if (e.key === 'Escape') {
      closePalette(); closeTerminal(); closeAssistant(); closeDrawer();
      if (lb) closeLb();
      if (links && links.classList.contains('open')) {
        links.classList.remove('open');
        document.body.classList.remove('menu-open');
        if (toggle) {
          toggle.setAttribute('aria-expanded', 'false');
          toggle.focus();
        }
      }
      return;
    }
    if (typing) return;
    if (e.key === '?') { toast('Shortcuts', '⌘/Ctrl K menu · ⌘/Ctrl ` terminal · ? help', '⌘'); }

    if (e.key === konami[seq]) {
      seq++;
      if (seq === konami.length) {
        seq = 0;
        document.documentElement.setAttribute('data-dev', 'on');
        toast('Developer mode', 'Konami accepted. The grid is visible.', '⌘');
        unlock('konami', 'Developer mode', 'You entered the Konami code');
        document.body.classList.add('dev-mode');
        setTimeout(function () { document.body.classList.remove('dev-mode'); }, 9000);
      }
    } else if (e.key !== 'Shift') seq = 0;
  });

  /* logo secret */
  var logoClicks = 0;
  document.addEventListener('click', function (e) {
    var logo = e.target.closest && e.target.closest('.brand');
    if (!logo) return;
    logoClicks++;
    if (logoClicks === 5) { toast('You found the mark', 'Five clicks on the logo. Curious mind.', '◆'); unlock('logo', 'Attention to detail', 'Five clicks on the brand mark'); logoClicks = 0; }
  });

  /* global controls binding */
  document.addEventListener('click', function (e) {
    var open = e.target.closest && e.target.closest('[data-open]');
    if (!open) return;
    var what = open.getAttribute('data-open');
    if (what === 'assistant') openAssistant();
    if (what === 'terminal') openTerminal();
    if (what === 'palette') openPalette();
    if (what === 'settings') openDrawer();
  });

  /* footer time + year */
  function tickClock() {
    var clock = $('#localClock');
    if (!clock) return;
    try {
      clock.textContent = new Date().toLocaleTimeString('en-NG', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit' });
    } catch (e) { clock.textContent = new Date().toLocaleTimeString(); }
  }
  setInterval(tickClock, 30000);
  tickClock();
  $$('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  /* page load entrance */
  window.addEventListener('load', function () {
    document.body.classList.add('loaded');
  });
})();
