(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var views = $$('[data-view]'), bundle = views.length > 0;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* boot screen (once per session) */
  try {
    if (!reduce && !sessionStorage.getItem('pz-boot')) {
      sessionStorage.setItem('pz-boot', '1');
      var b = document.createElement('div'); b.id = 'boot'; b.innerHTML = '<div class="boot-box"><img class="boot-logo" src="assets/logo-mark.png" alt=""><div class="boot-text"></div></div>'; document.body.appendChild(b);
      var lines = ['$ booting portfolio…', '$ loading 11 works… ok', '$ waking up the bot… ok', '$ ready.'], li = 0, out = b.querySelector('.boot-text');
      var iv = setInterval(function () {
        out.textContent += (li ? '\n' : '') + lines[li++];
        if (li >= lines.length) { clearInterval(iv); setTimeout(function () { b.classList.add('out'); setTimeout(function () { b.remove(); }, 600); }, 350); }
      }, 260);
    }
  } catch (e) { /* storage blocked — skip the intro */ }

  /* typed roles (re-finds #typed each tick so it survives page swaps) */
  if (!reduce) {
    var P = ['a Full-Stack Developer', 'a UI/UX Designer', 'an App Developer (in progress)', 'into Cybersecurity & Networking (in progress)', 'a Graphics Designer', 'a CCTV Installer', 'an AI Prompt Engineer', 'a Photographer', 'a Cinematographer'];
    var pi = 0, ci = P[0].length, del = true;
    (function tick() {
      var typed = $('#typed');
      if (!typed) { setTimeout(tick, 700); return; }
      var w = P[pi], d = del ? 28 : 65;
      ci += del ? -1 : 1; typed.textContent = w.slice(0, ci);
      if (!del && ci === w.length) { del = true; d = 1600; }
      else if (del && ci === 0) { del = false; pi = (pi + 1) % P.length; d = 320; }
      setTimeout(tick, d);
    })();
  }

  /* 3D scroll reveals */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target; el.classList.add('in'); io.unobserve(el);
      setTimeout(function () { el.style.transitionDelay = ''; }, 1400);
    });
  }, { threshold: 0.12 });
  function watch(root) {
    $$('.reveal', root).forEach(function (el, i) {
      if (el.dataset.w) return; el.dataset.w = '1';
      el.style.transitionDelay = ((i % 4) * 70) + 'ms'; io.observe(el);
    });
  }
  watch();

  /* counters */
  var cio = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target, n = +el.dataset.count, c = 0; cio.unobserve(el);
      var t = setInterval(function () { c++; el.textContent = c; if (c >= n) clearInterval(t); }, 90);
    });
  }, { threshold: 0.6 });
  function watchCounts() { $$('[data-count]').forEach(function (el) { if (!el.dataset.cw) { el.dataset.cw = '1'; cio.observe(el); } }); }
  watchCounts();

  /* nav, progress, back-to-top, hero parallax */
  var nt = $('#navToggle'), nl = $('#navLinks'), pg = $('#progress'), nav = $('#siteNav'), btt = $('#backToTop');
  var backdrop = document.createElement('div'); backdrop.className = 'nav-backdrop'; document.body.appendChild(backdrop);
  function setMenu(o) {
    if (!nl || !nt) return;
    nl.classList.toggle('open', o); nt.classList.toggle('open', o); document.body.classList.toggle('menu-open', o);
    nt.setAttribute('aria-expanded', String(o)); nt.setAttribute('aria-label', o ? 'Close menu' : 'Open menu');
  }
  if (nt && nl) nt.addEventListener('click', function () { setMenu(!nl.classList.contains('open')); });
  backdrop.addEventListener('click', function () { setMenu(false); });
  window.addEventListener('resize', function () { if (window.innerWidth > 860) setMenu(false); });
  function onScroll() {
    var y = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight, hp = $('.hero-photo:not([hidden])');
    if (pg) pg.style.width = (h > 0 ? y / h * 100 : 0) + '%';
    if (nav) nav.classList.toggle('scrolled', y > 40);
    if (btt) btt.classList.toggle('show', y > 600);
    var photo = document.querySelector('[data-view]:not([hidden]) .hero-photo') || document.querySelector('.hero-photo');
    if (photo && !reduce) photo.style.transform = 'translateY(' + (y * 0.08) + 'px)';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  if (btt) btt.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* 3D page transitions */
  function leave(fn) { if (reduce) { fn(); return; } document.body.classList.add('leaving'); setTimeout(fn, 380); }
  window.addEventListener('pageshow', function () { document.body.classList.remove('leaving'); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.target || a.hasAttribute('download')) return;
    var h = a.getAttribute('href') || '';
    setMenu(false);
    if (bundle && /^#\//.test(h)) { e.preventDefault(); if (h !== location.hash) leave(function () { location.hash = h; }); }
    else if (!bundle && /^[\w-]+\.html?(#.*)?$/.test(h)) { e.preventDefault(); go(h, true); }
  });


  /* in-page navigation: swap <main> instead of reloading, so music and the bot keep running */
  var busy = false, curPath = location.pathname;
  function go(h, push) {
    if (busy) return; busy = true; document.body.classList.add('leaving');
    var t0 = Date.now();
    fetch(h, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok || (r.headers.get('content-type') || '').indexOf('html') < 0) throw new Error('bad response');
      return r.text().then(function (t) { return { t: t, u: r.url }; });
    }).then(function (o) {
      var d = new DOMParser().parseFromString(o.t, 'text/html'), nm = d.querySelector('main');
      if (!nm || !$('main')) throw new Error('no main');
      setTimeout(function () {
        $('main').replaceWith(document.importNode(nm, true));
        document.title = d.title;
        var n2 = d.querySelector('#navLinks'); if (n2 && nl) nl.innerHTML = n2.innerHTML;
        var md = d.querySelector('meta[name="description"]'), cd = $('meta[name="description"]');
        if (md && cd) cd.setAttribute('content', md.getAttribute('content'));
        if (push) history.pushState({ pz: 1 }, '', o.u);
        curPath = location.pathname;
        document.body.classList.remove('leaving'); window.scrollTo(0, 0); afterSwap(); busy = false;
      }, reduce ? 0 : Math.max(0, 380 - (Date.now() - t0)));
    }).catch(function () { busy = false; location.href = h; });
  }
  function afterSwap() {
    untilt(); mag = null; hpImg = null;
    setMenu(false);
    watch(); watchCounts(); buildTour(); onScroll(); if (window.pzExp) window.pzExp.init();
  }
  window.addEventListener('popstate', function () { if (!bundle && location.pathname !== curPath) go(location.href, false); });

  /* hash router (single-file bundle only) */
  function route() {
    if (!bundle) return;
    var name = (location.hash.replace(/^#\/?/, '') || 'home').split('/')[0];
    var cur = views.filter(function (v) { return v.dataset.view === name; })[0] || views[0];
    views.forEach(function (v) { v.hidden = v !== cur; });
    document.title = cur.dataset.title; document.body.classList.remove('leaving');
    $$('.nav-links a').forEach(function (a) { var on = a.getAttribute('href') === '#/' + cur.dataset.view; a.classList.toggle('active', on); });
    window.scrollTo(0, 0); cur.style.animation = 'none'; void cur.offsetWidth; cur.style.animation = '';
    watch(cur); buildTour(); onScroll(); if (window.pzExp) window.pzExp.init();
  }
  window.addEventListener('hashchange', route);

  /* 3D tilt + cursor ring */
  var tcur = null, ring = null, mag = null, hpImg = null;
  function untilt() { if (tcur) { tcur.style.transform = ''; tcur = null; } }
  if (fine && !reduce) {
    ring = document.createElement('div'); ring.className = 'cursor-dot'; document.body.appendChild(ring);
    document.addEventListener('pointermove', function (e) {
      ring.classList.add('on'); ring.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
      var t = e.target.closest ? e.target : null;
      ring.classList.toggle('big', !!(t && t.closest('a,button,.card,.chip')));
      var mb = t && t.closest('.btn-primary,.btn-ghost');
      if (mag && mag !== mb) { mag.style.transform = ''; mag = null; }
      if (mb) { var br = mb.getBoundingClientRect(); mag = mb; mb.style.transform = 'translate(' + ((e.clientX - br.left - br.width / 2) * 0.22) + 'px,' + ((e.clientY - br.top - br.height / 2) * 0.3) + 'px)'; }
      hpImg = hpImg || $('.hero-photo img');
      if (hpImg) hpImg.style.transform = 'scale(1.06) translate(' + ((0.5 - e.clientX / window.innerWidth) * 22) + 'px,' + ((0.5 - e.clientY / window.innerHeight) * 16) + 'px)';
      var c = t && t.closest('.tilt');
      if (tcur && tcur !== c) untilt();
      if (!c) return; tcur = c;
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--mx', (x * 100) + '%'); c.style.setProperty('--my', (y * 100) + '%');
      c.style.transform = 'perspective(900px) rotateX(' + ((0.5 - y) * 9) + 'deg) rotateY(' + ((x - 0.5) * 11) + 'deg) translateZ(8px)';
    });
    document.documentElement.addEventListener('mouseleave', function () { untilt(); ring.classList.remove('on'); });
  }

  /* works filter */
  document.addEventListener('click', function (e) {
    var chip = e.target.closest && e.target.closest('.chip'); if (!chip) return;
    var f = chip.dataset.f;
    $$('.chip').forEach(function (c) { c.classList.toggle('on', c === chip); });
    $$('.works-grid .card').forEach(function (card) {
      var show = f === 'all' || (card.dataset.cats || '').split(' ').indexOf(f) > -1;
      card.classList.toggle('hide', !show);
      if (show) { card.classList.add('in'); card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop'); }
    });
  });

  /* works modal */
  var W = []; try { W = JSON.parse($('#works-data').textContent); } catch (err) { W = []; }
  var modal = $('#modal'), lastFocus = null;
  var gal = { set: 'web', i: 0 };
  function gSets(w) { return ['web', 'mobile'].filter(function (k) { return w.gallery[k] && w.gallery[k].length; }); }
  function galHtml(w) {
    var sets = gSets(w); if (sets.indexOf(gal.set) < 0) { gal.set = sets[0]; gal.i = 0; }
    var list = w.gallery[gal.set], it = list[gal.i], lab = { web: 'Desktop', mobile: 'Mobile' };
    var tabs = sets.length > 1 ? '<div class="m-gal-tabs">' + sets.map(function (k) { return '<button class="m-tab' + (gal.set === k ? ' on' : '') + '" data-set="' + k + '">' + lab[k] + ' · ' + w.gallery[k].length + '</button>'; }).join('') + '</div>' : '';
    return '<div class="m-gal">' + tabs +
      '<div class="m-gal-stage" data-set="' + gal.set + '"><img src="' + esc(it.src) + '" alt="' + esc(w.title + ' — ' + it.title) + '"></div>' +
      '<div class="m-gal-bar"><button class="m-nav" data-d="-1" aria-label="Previous screen">‹</button><div class="m-gal-cap"><b>' + (gal.i + 1) + ' / ' + list.length + ' · ' + esc(it.title) + '</b>' + esc(it.desc) + '</div><button class="m-nav" data-d="1" aria-label="Next screen">›</button></div></div>';
  }
  function curWork() { return W.filter(function (x) { return x.id === modal.dataset.id; })[0]; }
  function galStep(d) { var w = curWork(); if (!w || !w.gallery || !$('.m-gal', modal)) return; if (!w.gallery[gal.set]) return; var n = w.gallery[gal.set].length; gal.i = (gal.i + d + n) % n; $('.m-media', modal).innerHTML = galHtml(w); }
  function mediaHtml(w) {
    if (w.gallery) return galHtml(w);
    return w.img ? '<img src="' + esc(w.img) + '" alt="' + esc(w.title) + ' screenshot">'
      : '<div class="m-icon"><svg viewBox="0 0 24 24" width="84" height="84" aria-hidden="true">' + w.icon + '</svg><span class="preview-label">' + esc(w.label) + '</span></div>';
  }
  function openModal(id) {
    var w = W.filter(function (x) { return x.id === id; })[0]; if (!w || !modal) return;
    lastFocus = document.activeElement; gal = { set: 'web', i: 0 };
    var acts = w.links.map(function (l, i) { return '<a class="' + (i ? 'btn-ghost' : 'btn-primary') + '" href="' + esc(l[1]) + '" target="_blank" rel="noopener noreferrer">' + esc(l[0]) + ' ↗</a>'; }).join('');
    if (w.links.length) acts += '<button class="btn-ghost" data-embed="' + esc(w.links[0][1]) + '">Interactive preview</button>';
    modal.innerHTML = '<div class="modal-box' + (w.gallery ? ' has-gal' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(w.title) + '"><div class="m-media' + (w.gallery ? ' gal' : '') + '">' + mediaHtml(w) + '</div><div class="m-info">' +
      '<span class="kicker">' + esc(w.kicker) + '</span><h3>' + esc(w.title) + '</h3><p>' + esc(w.desc) + '</p>' +
      '<div class="tags">' + w.tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="m-detail">' + w.det.map(function (d) { return '<p><strong>' + esc(d[0]) + ' —</strong> ' + esc(d[1]) + '</p>'; }).join('') + '</div>' +
      '<div class="m-actions">' + acts + '</div><p class="m-hint" hidden>Some sites block embedding — if the preview stays blank, use the button above to open it in a new tab.</p></div></div>' +
      '<button class="m-close" aria-label="Close preview">×</button>';
    modal.dataset.id = id; modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    $('.m-close', modal).focus();
  }
  var RESUME_PAGES = ['assets/resume-1.jpg', 'assets/resume-2.jpg'];
  function openResume(href) {
    if (!modal) return; lastFocus = document.activeElement; href = href || 'assets/resume.pdf';
    var tab = /^data:/.test(href) ? '' : '<a class="btn-ghost" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">Open in new tab</a>';
    modal.innerHTML = '<div class="modal-box resume-box" role="dialog" aria-modal="true" aria-label="Resume preview"><div class="rv-bar"><b>Resume · Promise Captain Zachariah</b><div class="rv-act"><a class="btn-primary" href="' + esc(href) + '" download="Promise-Captain-Zachariah-CV.pdf">Download PDF</a>' + tab + '</div></div>' +
      '<div class="rv-pages">' + RESUME_PAGES.map(function (p, i) { return '<img src="' + p + '" alt="Resume page ' + (i + 1) + ' of ' + RESUME_PAGES.length + '">'; }).join('') + '</div></div><button class="m-close" aria-label="Close preview">×</button>';
    modal.dataset.id = 'resume'; modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    $('.m-close', modal).focus();
  }
  function closeModal() {
    if (!modal || !modal.classList.contains('open')) return;
    modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); modal.innerHTML = ''; document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    var rv = t.closest('[data-resume]'); if (rv) { e.preventDefault(); openResume(rv.getAttribute('href')); return; }
    var tab = t.closest('.m-tab');
    if (tab) { var cw = curWork(); gal.set = tab.dataset.set; gal.i = 0; $('.m-media', modal).innerHTML = galHtml(cw); return; }
    var nv = t.closest('.m-nav'); if (nv) { galStep(+nv.dataset.d); return; }
    var em = t.closest('[data-embed]');
    if (em) {
      var w = W.filter(function (x) { return x.id === modal.dataset.id; })[0], m = $('.m-media', modal), on = em.dataset.on === '1';
      if (on) { m.innerHTML = mediaHtml(w); em.dataset.on = '0'; em.textContent = 'Interactive preview'; $('.m-hint', modal).hidden = true; }
      else { m.innerHTML = '<iframe src="' + esc(em.dataset.embed) + '" title="' + esc(w.title) + ' interactive preview" loading="lazy" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"></iframe>'; em.dataset.on = '1'; em.textContent = 'Show screenshot'; $('.m-hint', modal).hidden = false; }
      return;
    }
    if (t.closest('.m-close') || t === modal) { closeModal(); return; }
    var card = t.closest('.card[data-id]');
    if (card && !t.closest('a')) openModal(card.dataset.id);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeModal(); closeCm(); setMenu(false); }
    if (modal && modal.classList.contains('open') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) galStep(e.key === 'ArrowRight' ? 1 : -1);
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.card[data-id]')) { e.preventDefault(); openModal(e.target.dataset.id); }
  });

  /* guided tour */
  var tour = null, stops = [], si = -1;
  function buildTour() {
    if (tour) { tour.remove(); tour = null; }
    var root = document.querySelector('[data-view]:not([hidden])') || document;
    stops = $$('[data-tour]', root).filter(function (s) { return s.getAttribute('data-tour') !== 'Intro' || true; }); si = -1;
    if (stops.length < 2) return;
    tour = document.createElement('div'); tour.className = 'tour';
    tour.innerHTML = '<span>Guided tour · <b>tap ›</b> to walk through</span><button aria-label="Next stop">›</button>';
    document.body.appendChild(tour);
    $('button', tour).addEventListener('click', function () {
      si = (si + 1) % stops.length;
      stops[si].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      $('span', tour).innerHTML = 'Stop ' + (si + 1) + '/' + stops.length + ' · <b>' + esc(stops[si].getAttribute('data-tour')) + '</b>';
    });
  }

  /* contact form -> /api/contact (Vercel serverless function) */
  document.addEventListener('submit', function (e) {
    var form = e.target; if (!form || form.id !== 'contactForm') return;
    e.preventDefault();
    var msg = $('#formMsg'), btn = $('button[type=submit]', form), d = {};
    new FormData(form).forEach(function (v, k) { d[k] = typeof v === 'string' ? v.trim() : v; });
    function say(t, ok) { msg.textContent = t; msg.className = 'form-banner ' + (ok ? 'form-banner-ok' : 'form-banner-err'); msg.hidden = false; }
    if (!d.name || !d.email || !d.message) { say('Please fill in every field.', false); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) { say('Please enter a valid email address.', false); return; }
    if (window.grecaptcha && form.querySelector('.g-recaptcha')) d.token = window.grecaptcha.getResponse();
    btn.disabled = true; btn.textContent = 'Sending…';
    fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && j.ok, j: j }; }); })
      .then(function (o) {
        if (o.ok) { say('Thanks — your message is on its way. I will reply by email.', true); form.reset(); if (window.grecaptcha && form.querySelector('.g-recaptcha')) window.grecaptcha.reset(); }
        else say(o.j.error || 'Something went wrong. Please email me directly.', false);
      })
      .catch(function () { say('Could not reach the server. Please email me directly.', false); })
      .then(function () { btn.disabled = false; btn.textContent = 'Send message'; });
  });

  /* toast + copy */
  function toast(t) {
    var el = $('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }
  function copy(txt) {
    function fb() { var ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } ta.remove(); toast(ok ? 'Copied: ' + txt : 'Press Ctrl+C to copy: ' + txt); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { toast('Copied: ' + txt); }, fb); else fb();
  }
  document.addEventListener('click', function (e) { var c = e.target.closest && e.target.closest('[data-copy]'); if (c) copy(c.dataset.copy); });

  /* accent switcher (second colour) */
  var COLORS = ['#f5b94a', '#ff7a6b', '#34d399', '#7dd3fc'];
  function setGold(c, save) {
    document.documentElement.style.setProperty('--gold', c);
    $$('.sw').forEach(function (s) { s.classList.toggle('on', s.dataset.c === c); });
    window.dispatchEvent(new CustomEvent('pz-accent', { detail: c }));
    if (save) { try { localStorage.setItem('pz-gold', c); } catch (e) { /* ignore */ } }
  }
  document.addEventListener('click', function (e) { var s = e.target.closest && e.target.closest('.sw'); if (s) setGold(s.dataset.c, true); });
  var saved = null; try { saved = localStorage.getItem('pz-gold'); } catch (e) { saved = null; }
  setGold(COLORS.indexOf(saved) > -1 ? saved : COLORS[0], false);

  /* command palette (Ctrl/Cmd + K, or "/") */
  var cm = null, cmList = [], cmSel = 0;
  var kb = $('#cmdkBtn'); if (kb && /Mac|iPhone|iPad/.test(navigator.platform)) kb.textContent = '⌘K';
  function cmItems() {
    var it = [];
    $$('.nav-links a').forEach(function (a) { it.push({ t: a.textContent, k: 'Page', run: function () { a.click(); } }); });
    W.forEach(function (w) { it.push({ t: w.title, k: 'Work', run: function () { openModal(w.id); } }); });
    var mail = $('.foot-links a[href^="mailto:"]');
    if (mail) it.push({ t: 'Copy email address', k: 'Action', run: function () { copy(mail.getAttribute('href').slice(7)); } });
    $$('.foot-links a[target]').forEach(function (a) { it.push({ t: 'Open ' + a.textContent, k: 'Link', run: function () { window.open(a.href, '_blank', 'noopener'); } }); });
    if (window.pzExp) it.push({ t: 'Open developer terminal', k: 'Action', run: window.pzExp.openTerminal });
    if (window.pzMusic) { it.push({ t: 'Play / pause music', k: 'Music', run: window.pzMusic.toggle }); it.push({ t: 'Next song', k: 'Music', run: window.pzMusic.next }); }
    it.push({ t: 'View resume', k: 'Action', run: function () { var r = $('a[data-resume]'); if (r) r.click(); } });
    return it;
  }
  function cmRender(q) {
    var all = cmItems(); q = (q || '').toLowerCase();
    cmList = all.filter(function (i) { return !q || i.t.toLowerCase().indexOf(q) > -1 || i.k.toLowerCase().indexOf(q) > -1; });
    cmSel = 0; var ul = $('ul', cm);
    ul.innerHTML = cmList.length ? cmList.map(function (i, n) { return '<li role="option" data-n="' + n + '"' + (n ? '' : ' class="sel"') + '><b>' + esc(i.t) + '</b><span>' + i.k + '</span></li>'; }).join('') : '<li><b>No matches</b></li>';
  }
  function cmMark() { $$('li', cm).forEach(function (li, n) { li.classList.toggle('sel', n === cmSel); }); var s = $('li.sel', cm); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' }); }
  function cmRun(n) { var it = cmList[n]; if (!it) return; closeCm(); setTimeout(it.run, 60); }
  function openCm() {
    if (cm) return; closeModal();
    cm = document.createElement('div'); cm.className = 'cmdk';
    cm.innerHTML = '<div class="cmdk-box" role="dialog" aria-modal="true" aria-label="Command menu"><input type="text" placeholder="Jump to a page, a work or an action…" aria-label="Search commands" autocomplete="off"><ul role="listbox"></ul><div class="cmdk-hint">↑ ↓ to move · Enter to open · Esc to close</div></div>';
    document.body.appendChild(cm); cmRender('');
    var inp = $('input', cm); inp.focus();
    inp.addEventListener('input', function () { cmRender(inp.value); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); cmSel = Math.min(cmList.length - 1, cmSel + 1); cmMark(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); cmSel = Math.max(0, cmSel - 1); cmMark(); }
      else if (e.key === 'Enter') { e.preventDefault(); cmRun(cmSel); }
    });
    cm.addEventListener('click', function (e) { var li = e.target.closest('li[data-n]'); if (li) cmRun(+li.dataset.n); else if (e.target === cm) closeCm(); });
  }
  function closeCm() { if (cm) { cm.remove(); cm = null; } }
  if (kb) kb.addEventListener('click', openCm);
  document.addEventListener('keydown', function (e) {
    var typing = /INPUT|TEXTAREA/.test((e.target.tagName || ''));
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cm ? closeCm() : openCm(); }
    else if (e.key === '/' && !typing && !cm) { e.preventDefault(); openCm(); }
  });

  /* bot speech bubbles */
  function say(t, ms) {
    var b = $('.bot-logo'); if (!b) return;
    var s = $('.bot-say', b); if (!s) { s = document.createElement('span'); s.className = 'bot-say'; s.setAttribute('role', 'status'); b.appendChild(s); }
    s.textContent = t; s.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(function () { s.classList.remove('show'); }, ms || 4200);
  }
  var said = {};
  try { if (!sessionStorage.getItem('pz-hi')) { sessionStorage.setItem('pz-hi', '1'); setTimeout(function () { say('Hi, I’m the PZ bot. Press Ctrl+K to jump anywhere.', 5200); }, reduce ? 800 : 3300); } } catch (e) { /* skip */ }
  window.addEventListener('scroll', function () {
    var h = document.documentElement.scrollHeight - window.innerHeight; if (h < 400) return; var p = window.scrollY / h;
    if (p > 0.45 && !said.mid) { said.mid = 1; say('Enjoying the tour? Tap a card to open the full preview.'); }
    if (p > 0.96 && !said.end) { said.end = 1; say('That’s the end — say hello on the Contact page!'); }
  }, { passive: true });

  window.pzOpenWork = openModal; window.pzW = function () { return W; }; window.pzToast = toast;
  if (bundle) route(); else buildTour();
  onScroll();
})();
