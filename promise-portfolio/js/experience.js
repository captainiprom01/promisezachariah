/* Visual experience layer. Page-level features are (re)initialised by pzExp.init() on load and after every in-page navigation. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function works() { return typeof window.pzW === 'function' ? window.pzW() : []; }

  /* ---------- portfolio facts (from the CV / site content) ---------- */
  var SK = [
    { id: 'dev', name: 'Software Development', short: 'Software', tools: ['HTML5', 'CSS3', 'JavaScript', 'React', 'Node.js', 'REST APIs', 'MySQL', 'PostgreSQL', 'MongoDB', 'Git & GitHub'], projects: ['kinvohub', 'duka', 'pos', 'school'],
      desc: 'Front-end and back-end web development: responsive interfaces connected to APIs and databases, then deployed online.', uses: 'Building full-stack web apps, connecting interfaces to back-end services, and deploying them on Render, Vercel and Railway.', note: 'App development is still in progress.' },
    { id: 'design', name: 'UI/UX & Product Design', short: 'UI/UX', tools: ['Figma', 'Adobe XD', 'Wireframing', 'UI design', 'Responsive layouts', 'Design systems', 'Prototyping'], projects: ['seepoint', 'trustpay', 'chopnow', 'easytp', 'smarttank', 'powen', 'lawfirm', 'school', 'kinvohub'],
      desc: 'Designing web and mobile interfaces, from wireframes to responsive, prototyped screens.', uses: 'Turning ideas into interface designs in Figma and handing them over as working front ends.' },
    { id: 'ai', name: 'Artificial Intelligence', short: 'AI', tools: ['Prompt engineering', 'AI-assisted coding', 'Code review & refinement', 'AI API integration', 'Figma AI'], projects: ['lawfirm', 'powen'],
      desc: 'Using AI tools to speed up design and development, then checking and refining the output for correctness and quality.', uses: 'Structured prompts for design, coding and prototyping, and iterating on AI-generated code and interfaces.' },
    { id: 'security', name: 'Cybersecurity', short: 'Security', status: 'In progress', tools: ['Security fundamentals'], projects: [],
      desc: 'Foundational experience, with learning still in progress.', uses: 'Applying the basics while learning more.' },
    { id: 'network', name: 'Networking & Infrastructure', short: 'Networking', status: 'In progress', tools: ['IP addressing', 'Router configuration', 'Network troubleshooting', 'CCTV installation', 'Camera configuration'], projects: ['smarttank', 'kinvohub'],
      desc: 'Hands-on networking and CCTV work from industrial training, plus deploying and troubleshooting hosted applications.', uses: 'Setting up routers and IP addressing, installing and configuring CCTV cameras, and fixing hosting and configuration issues.' },
    { id: 'graphic', name: 'Graphic Design', short: 'Graphics', tools: ['Flyer & poster design', 'Brand identity', 'Visual communication', 'Promotional materials'], projects: ['graphic-designs'],
      desc: 'Visual design for flyers, posters and brand identity.', uses: 'Creating promotional materials and practising brand identity design.' },
    { id: 'motion', name: 'Motion Graphics', short: 'Motion', tools: ['Motion graphics', 'Compositing', 'Vertical video', 'Visual rhythm'], projects: ['vanta'],
      desc: 'Animated visual communication for teasers, promos and other short-form digital pieces.', uses: 'Building motion-led visual pieces with compositing, pacing and vertical-video composition.' },
    { id: 'media', name: 'Photography & Cinematography', short: 'Photo & Film', tools: ['Photography', 'Cinematography', 'Visual content creation'], projects: [],
      desc: 'Visual storytelling through still and moving images.', uses: 'Producing photos and cinematic footage for digital content.' }
  ];
  var SERVICES = ['Web & App Development (app development in progress)', 'UI/UX Design', 'Motion Graphics', 'Cybersecurity & Networking (in progress)', 'CCTV Installation', 'Graphics Design', 'AI Prompt Engineering', 'Photography', 'Cinematography'];

  /* ---------- GitHub (public API, cached for an hour) ---------- */
  function ghRepos() {
    var K = 'pz-gh', now = Date.now(), cached = null;
    try { cached = JSON.parse(localStorage.getItem(K)); } catch (e) { cached = null; }
    if (cached && now - cached.t < 3600000) return Promise.resolve(cached.d);
    return fetch('https://api.github.com/users/captainiprom01/repos?sort=pushed&per_page=8', { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (r) { if (!r.ok) throw new Error('github ' + r.status); return r.json(); })
      .then(function (d) {
        var out = d.filter(function (r) { return !r.fork; }).slice(0, 5).map(function (r) { return { name: r.name, desc: r.description, lang: r.language, url: r.html_url, pushed: r.pushed_at }; });
        try { localStorage.setItem(K, JSON.stringify({ t: now, d: out })); } catch (e) { /* ignore */ }
        return out;
      }).catch(function (err) { if (cached) return cached.d; throw err; });
  }
  function ago(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000; if (isNaN(s)) return '';
    if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago';
    if (s < 2592000) return Math.round(s / 86400) + ' days ago'; return Math.round(s / 2592000) + ' months ago';
  }

  /* ---------- navigation: sliding indicator + section rail ---------- */
  function navIndicator() {
    var ul = $('#navLinks'); if (!ul) return;
    var ind = $('.nav-ind', ul);
    if (!ind) { ind = document.createElement('span'); ind.className = 'nav-ind'; ind.setAttribute('aria-hidden', 'true'); ul.appendChild(ind); }
    function to(a) { if (!a || window.innerWidth <= 860) { ind.style.opacity = 0; return; } var u = ul.getBoundingClientRect(), r = a.getBoundingClientRect(); ind.style.opacity = 1; ind.style.width = r.width + 'px'; ind.style.transform = 'translateX(' + (r.left - u.left) + 'px)'; }
    var act = function () { return $('a.active', ul); };
    if (!ul.__pz) {
      ul.__pz = 1;
      ul.addEventListener('pointerover', function (e) { var a = e.target.closest && e.target.closest('a'); if (a) to(a); });
      ul.addEventListener('focusin', function (e) { var a = e.target.closest && e.target.closest('a'); if (a) to(a); });
      ul.addEventListener('pointerleave', function () { to(act()); });
      ul.addEventListener('focusout', function () { to(act()); });
      window.addEventListener('resize', function () { to(act()); });
    }
    ind.style.transition = 'none'; to(act()); void ind.offsetWidth; ind.style.transition = '';
  }
  var railIO = null;
  function rail() {
    var old = $('.rail'); if (old) old.remove(); if (railIO) { railIO.disconnect(); railIO = null; }
    var secs = $$('main:not([hidden]) [data-tour]'); if (secs.length < 3) return;
    var nav = document.createElement('div'); nav.className = 'rail'; nav.setAttribute('role', 'navigation'); nav.setAttribute('aria-label', 'Page sections');
    var dots = secs.map(function (s) {
      var label = s.getAttribute('data-tour'), b = document.createElement('button'); b.type = 'button'; b.className = 'rail-dot';
      b.setAttribute('aria-label', 'Go to ' + label); b.innerHTML = '<span class="rail-lab">' + esc(label) + '</span>';
      b.addEventListener('click', function () { s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }); nav.appendChild(b); return b;
    });
    document.body.appendChild(nav);
    railIO = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var i = secs.indexOf(e.target); dots.forEach(function (d, n) { d.classList.toggle('on', n === i); }); } }); }, { rootMargin: '-45% 0px -45% 0px' });
    secs.forEach(function (s) { railIO.observe(s); });
  }

  /* ---------- text reveal ---------- */
  var splitIO = null;
  function splitText() {
    if (reduce) return;
    if (!splitIO) splitIO = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in-view'); splitIO.unobserve(e.target); } }); }, { threshold: 0.2 });
    $$('.hero h1, .page-hero h1, main section h2.reveal, .cta h2').forEach(function (h) {
      if (h.dataset.sp) return; h.dataset.sp = '1'; h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim()); var n = 0;
      (function walk(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (c) {
          if (c.nodeType === 3) {
            var frag = document.createDocumentFragment();
            c.textContent.split(/(\s+)/).forEach(function (w) {
              if (!w) return;
              if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(' ')); return; }
              var o = document.createElement('span'), i = document.createElement('span'); o.className = 'w'; o.setAttribute('aria-hidden', 'true'); i.className = 'wi'; i.style.setProperty('--i', n++); i.textContent = w; o.appendChild(i); frag.appendChild(o);
            });
            node.replaceChild(frag, c);
          } else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
        });
      })(h);
      h.classList.add('split'); splitIO.observe(h);
    });
  }

  /* ---------- pinned horizontal storytelling (desktop) ---------- */
  var HS = null;
  function hsOff() {
    if (!HS) return; window.removeEventListener('scroll', HS.upd); window.removeEventListener('resize', HS.size);
    HS.sec.classList.remove('hs'); HS.sec.style.height = ''; HS.track.style.transform = ''; if (HS.bar.parentNode) HS.bar.parentNode.removeChild(HS.bar); HS = null;
  }
  function hstory() {
    hsOff();
    var sec = $('#works-preview'); if (!sec || !sec.offsetParent || reduce || !fine || window.innerWidth < 1000) return;
    var wrap = $('.wrap', sec), track = $('.work-track', sec); if (!wrap || !track) return;
    var bar = document.createElement('div'); bar.className = 'hs-bar'; bar.innerHTML = '<i></i>'; wrap.appendChild(bar);
    sec.classList.add('hs'); HS = { sec: sec, track: track, bar: bar, dist: 0 };
    HS.upd = function () { var r = sec.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / Math.max(1, sec.offsetHeight - window.innerHeight))); track.style.transform = 'translate3d(' + (-p * HS.dist) + 'px,0,0)'; bar.firstChild.style.transform = 'scaleX(' + p + ')'; };
    HS.size = function () { HS.dist = Math.max(0, track.scrollWidth - (window.innerWidth - 64)); sec.style.height = (window.innerHeight + HS.dist) + 'px'; HS.upd(); };
    window.addEventListener('scroll', HS.upd, { passive: true }); window.addEventListener('resize', HS.size); HS.size();
  }

  /* ---------- editorial project grid ---------- */
  var SPANS = [7, 5, 4, 4, 4, 6, 6];
  function layoutGrid() {
    var g = $('.works-grid'); if (!g) return; var i = 0;
    $$('.card', g).forEach(function (c) { if (c.classList.contains('hide')) return; c.dataset.span = SPANS[i++ % SPANS.length]; });
  }

  /* ---------- skills constellation ---------- */
  function constellation() {
    var host = $('.const-stage'); if (!host || host.dataset.built) return; host.dataset.built = '1';
    var W = works(), CX = 320, CY = 280, RC = 150, RP = 240, byId = {};
    W.forEach(function (w) { byId[w.id] = w; });
    var cats = SK.map(function (s, i) { var a = -Math.PI / 2 + i * 2 * Math.PI / SK.length; return { s: s, i: i, x: CX + Math.cos(a) * RC, y: CY + Math.sin(a) * RC }; });
    var projs = W.map(function (w, i) { var a = -Math.PI / 2 + (i + 0.5) * 2 * Math.PI / W.length; return { w: w, x: CX + Math.cos(a) * RP, y: CY + Math.sin(a) * RP, ax: Math.cos(a), ay: Math.sin(a) }; });
    var pById = {}; projs.forEach(function (p) { pById[p.w.id] = p; });
    var svg = '<svg viewBox="0 0 640 560" role="group" aria-label="Skills constellation: seven skill areas connected to related projects"><g class="c-lines">';
    cats.forEach(function (c) { svg += '<line class="l0" x1="' + CX + '" y1="' + CY + '" x2="' + c.x.toFixed(1) + '" y2="' + c.y.toFixed(1) + '" style="--i:' + c.i + '"/>'; });
    cats.forEach(function (c) { c.s.projects.forEach(function (id) { var p = pById[id]; if (p) svg += '<line class="lp" data-c="' + c.s.id + '" data-p="' + id + '" x1="' + c.x.toFixed(1) + '" y1="' + c.y.toFixed(1) + '" x2="' + p.x.toFixed(1) + '" y2="' + p.y.toFixed(1) + '"/>'; }); });
    svg += '</g><g class="c-projs">';
    projs.forEach(function (p) {
      var tx = p.x + p.ax * 14, anchor = p.ax > 0.3 ? 'start' : p.ax < -0.3 ? 'end' : 'middle', ty = p.y + p.ay * 14 + (Math.abs(p.ax) <= 0.3 ? (p.ay > 0 ? 8 : 0) : 4);
      svg += '<g class="c-proj" data-p="' + p.w.id + '" tabindex="0" role="button" aria-label="Open project ' + esc(p.w.title) + '"><circle r="16" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" class="hit"/><circle r="5.5" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" class="dot"/><text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" text-anchor="' + anchor + '">' + esc(p.w.title) + '</text></g>';
    });
    svg += '</g><g class="c-core"><circle cx="' + CX + '" cy="' + CY + '" r="36"/><text x="' + CX + '" y="' + (CY + 6) + '" text-anchor="middle">PZ</text></g><g class="c-cats">';
    cats.forEach(function (c) {
      svg += '<g class="c-node" data-c="' + c.s.id + '" tabindex="0" role="button" aria-pressed="false" aria-label="Skill area: ' + esc(c.s.name) + (c.s.status ? ' (' + c.s.status.toLowerCase() + ')' : '') + '" style="--i:' + c.i + '">' +
        '<circle class="hit" cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="40"/><circle class="halo" cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="30"/><circle class="body' + (c.s.status ? ' wip' : '') + '" cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="22"/><circle class="pip" cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="5"/>' +
        '<text class="lab" x="' + c.x.toFixed(1) + '" y="' + (c.y + 44).toFixed(1) + '" text-anchor="middle">' + esc(c.s.short) + '</text></g>';
    });
    svg += '</g></svg>';
    var chips = '<div class="const-chips" role="group" aria-label="Skill areas">' + SK.map(function (s) { return '<button type="button" data-c="' + s.id + '" aria-pressed="false">' + esc(s.short) + '</button>'; }).join('') + '</div>';
    host.innerHTML = svg + chips;
    var panel = $('.const-panel');
    function select(id, focus) {
      var s = SK.filter(function (x) { return x.id === id; })[0]; if (!s) return; host.dataset.sel = id;
      $$('.c-node', host).forEach(function (n) { var on = n.dataset.c === id; n.classList.toggle('on', on); n.setAttribute('aria-pressed', String(on)); });
      $$('.const-chips button', host).forEach(function (b) { var on = b.dataset.c === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      $$('.lp', host).forEach(function (l) { l.classList.toggle('on', l.dataset.c === id); });
      $$('.c-proj', host).forEach(function (p) { p.classList.toggle('rel', s.projects.indexOf(p.dataset.p) > -1); });
      var rel = s.projects.map(function (pid) { return byId[pid]; }).filter(Boolean);
      panel.innerHTML = '<div class="cp-head"><h3>' + esc(s.name) + '</h3>' + (s.status ? '<span class="cp-badge">' + esc(s.status) + '</span>' : '') + '</div><p>' + esc(s.desc) + '</p>' +
        (s.note ? '<p class="cp-note">' + esc(s.note) + '</p>' : '') +
        '<h4>Tools &amp; technologies</h4><div class="tags">' + s.tools.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' +
        '<h4>Practical applications</h4><p>' + esc(s.uses) + '</p><h4>Related projects</h4>' +
        (rel.length ? '<div class="cp-projects">' + rel.map(function (w) { return '<button type="button" data-open="' + esc(w.id) + '">' + esc(w.title) + ' <span aria-hidden="true">↗</span></button>'; }).join('') + '</div>' : '<p class="cp-empty">No project to show here yet.</p>');
      if (focus) panel.focus({ preventScroll: true });
    }
    host.addEventListener('click', function (e) {
      var n = e.target.closest('.c-node, .const-chips button'), p = e.target.closest('.c-proj');
      if (n) select(n.dataset.c); else if (p && window.pzOpenWork) window.pzOpenWork(p.dataset.p);
    });
    host.addEventListener('keydown', function (e) {
      var t = e.target; if (!t.matches) return;
      if ((e.key === 'Enter' || e.key === ' ') && t.matches('.c-node')) { e.preventDefault(); select(t.dataset.c); }
      else if ((e.key === 'Enter' || e.key === ' ') && t.matches('.c-proj')) { e.preventDefault(); if (window.pzOpenWork) window.pzOpenWork(t.dataset.p); }
      else if (/^Arrow/.test(e.key) && t.matches('.c-node')) { e.preventDefault(); var all = $$('.c-node', host), i = all.indexOf(t), d = /Right|Down/.test(e.key) ? 1 : -1; all[(i + d + all.length) % all.length].focus(); }
    });
    panel.addEventListener('click', function (e) { var b = e.target.closest('[data-open]'); if (b && window.pzOpenWork) window.pzOpenWork(b.dataset.open); });
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { host.classList.add('drawn'); io.disconnect(); } }, { threshold: 0.25 }); io.observe(host);
    select('dev');
  }

  /* ---------- command center ---------- */
  function world() {
    var rec = $('.world-recent'); if (rec) { var w = works().slice(-4).reverse(); rec.innerHTML = w.map(function (x) { return '<li>' + esc(x.title) + ' <em>' + esc(x.pill) + '</em></li>'; }).join(''); }
    var box = $('.gh-list'); if (!box || box.dataset.done) return; box.dataset.done = '1';
    ghRepos().then(function (repos) {
      box.innerHTML = repos.length ? repos.map(function (r) { return '<a class="gh-item" href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer"><b>' + esc(r.name) + '</b><span>' + esc(r.desc || 'No description yet') + '</span><small>' + (r.lang ? esc(r.lang) + ' · ' : '') + 'updated ' + esc(ago(r.pushed)) + '</small></a>'; }).join('') : '<p>No public repositories to show yet.</p>';
    }).catch(function () { box.innerHTML = '<p>GitHub activity could not load right now. <a href="https://github.com/captainiprom01" target="_blank" rel="noopener noreferrer">Open my GitHub ↗</a></p>'; });
  }

  /* ---------- developer terminal ---------- */
  var T = null, hist = [], hi = 0, busy = false;
  var CMDS = ['help', 'about', 'projects', 'open', 'skills', 'services', 'experience', 'github', 'contact', 'resume', 'theme', 'clear', 'exit'];
  var LINK = function (u, t) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(t || u) + '</a>'; };
  var COMMANDS = {
    help: function () { return ['<span class="tk">Available commands</span>', 'about · projects · open &lt;id&gt; · skills · services · experience · github · contact · resume · theme [name] · clear · exit', '<span class="td">Tab completes, ↑ ↓ shows history.</span>']; },
    about: function () { return ['<span class="tk">Promise Captain Zachariah</span> — Full-Stack Developer &amp; UI/UX Designer', 'Based in Abuja, Nigeria (remote). Computer Science student at Federal University Lokoja.', 'Builds web apps, designs interfaces in Figma, works with AI-assisted development, networking and CCTV, and makes graphics and photography.']; },
    projects: function () { return ['<span class="tk">Projects</span> <span class="td">— type “open &lt;id&gt;” to preview one</span>'].concat(works().map(function (w) { return '<span class="tg">' + esc(w.id) + '</span> · ' + esc(w.title) + ' <span class="td">(' + esc(w.pill) + ')</span>'; })); },
    open: function (a) {
      var q = (a[0] || '').toLowerCase(); if (!q) return ['usage: open &lt;project-id&gt;  <span class="td">(see “projects”)</span>'];
      var w = works().filter(function (x) { return x.id === q || x.title.toLowerCase().indexOf(q) > -1; })[0];
      if (!w) return ['<span class="te">no project matches “' + esc(q) + '”</span>'];
      setTimeout(function () { closeTerm(); if (window.pzOpenWork) window.pzOpenWork(w.id); }, 450); return ['opening <span class="tk">' + esc(w.title) + '</span>…'];
    },
    skills: function () { return ['<span class="tk">Skill areas</span>'].concat(SK.map(function (s) { return '<span class="tg">' + esc(s.short) + '</span>' + (s.status ? ' <span class="td">(' + esc(s.status.toLowerCase()) + ')</span>' : '') + ' — ' + esc(s.tools.join(', ')); })); },
    services: function () { return ['<span class="tk">Services</span>'].concat(SERVICES.map(function (s) { return '• ' + esc(s); })); },
    experience: function () { return ['<span class="tk">Experience</span>', 'Independent projects — Full-Stack Developer &amp; UI/UX Designer <span class="td">(ongoing)</span>', 'Independent projects — AI Prompt Engineer &amp; AI-Assisted Developer <span class="td">(ongoing)</span>', 'SIWES trainee — SolemnTech Computer and Electronics School, Abuja <span class="td">(Apr–Oct 2026)</span>: networking, IP addressing, router configuration, CCTV installation', '<span class="tk">Education</span>', 'B.Sc. Computer Science — Federal University Lokoja <span class="td">(Oct 2023 – Nov 2027, expected)</span>']; },
    github: function () {
      return ghRepos().then(function (r) { return ['<span class="tk">github.com/captainiprom01</span> — ' + LINK('https://github.com/captainiprom01', 'open profile')].concat(r.map(function (x) { return '<span class="tg">' + esc(x.name) + '</span> · ' + esc(x.desc || 'no description') + ' <span class="td">(' + (x.lang ? esc(x.lang) + ', ' : '') + 'updated ' + esc(ago(x.pushed)) + ')</span>'; })); })
        .catch(function () { return ['could not reach GitHub right now — ' + LINK('https://github.com/captainiprom01', 'open profile')]; });
    },
    contact: function () { return ['<span class="tk">Contact</span>', 'email     ' + LINK('mailto:promisecaptainzachariah@gmail.com', 'promisecaptainzachariah@gmail.com'), 'whatsapp  ' + LINK('https://wa.me/2349067796989', 'chat on WhatsApp'), 'github    ' + LINK('https://github.com/captainiprom01', 'captainiprom01'), 'linkedin  ' + LINK('https://linkedin.com/in/promise-captain-zachariah', 'Promise Captain Zachariah')]; },
    resume: function () { setTimeout(function () { closeTerm(); var r = $('a[data-resume]'); if (r) r.click(); }, 450); return ['opening resume preview…']; },
    theme: function (a) {
      var names = { amber: '#f5b94a', coral: '#ff7a6b', mint: '#34d399', sky: '#7dd3fc' }, keys = Object.keys(names), cur = getComputedStyle(document.documentElement).getPropertyValue('--gold').trim().toLowerCase();
      var pick = a[0] && names[a[0].toLowerCase()] ? a[0].toLowerCase() : keys[(keys.map(function (k) { return names[k]; }).indexOf(cur) + 1) % keys.length];
      var sw = $('.sw[data-c="' + names[pick] + '"]'); if (sw) sw.click(); return ['accent set to <span class="tk">' + pick + '</span> <span class="td">(amber, coral, mint, sky)</span>'];
    },
    clear: function () { T.out.innerHTML = ''; return []; },
    exit: function () { setTimeout(closeTerm, 200); return ['bye 👋']; },
    sudo: function (a) { if (a.join(' ').toLowerCase() === 'hire promise') { setTimeout(function () { closeTerm(); var c = $('.nav-links a[href$="contact"], .nav-links a[href="#/contact"]'); if (c) c.click(); }, 900); return ['<span class="tg">permission granted.</span> taking you to the contact page…']; } return ['<span class="te">sudo: nice try</span>']; }
  };
  function termPrint(lines, done) {
    var i = 0; busy = true;
    (function step() {
      if (i >= lines.length) { busy = false; if (done) done(); return; }
      var d = document.createElement('div'); d.className = 'tl'; d.innerHTML = lines[i++]; T.out.appendChild(d); T.out.scrollTop = T.out.scrollHeight;
      if (reduce) step(); else setTimeout(step, 26);
    })();
  }
  function termRun(raw) {
    var line = raw.trim(); var echo = document.createElement('div'); echo.className = 'tl tin'; echo.innerHTML = '<span class="tp">❯</span> ' + esc(line); T.out.appendChild(echo);
    if (!line) return; hist.push(line); hi = hist.length;
    var parts = line.split(/\s+/), cmd = parts[0].toLowerCase(), fn = COMMANDS[cmd];
    if (!fn) { termPrint(['<span class="te">command not found: ' + esc(cmd) + '</span> — type <span class="tk">help</span>']); return; }
    Promise.resolve(fn(parts.slice(1))).then(function (lines) { if (lines && lines.length) termPrint(lines); });
  }
  function termOpen() {
    if (!T) {
      var el = document.createElement('div'); el.className = 'term'; el.id = 'term'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Developer terminal');
      el.innerHTML = '<div class="term-box"><div class="term-bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><b>promise@portfolio:~</b><button type="button" class="term-x" aria-label="Close terminal">×</button></div>' +
        '<div class="term-out" role="log" aria-live="polite"></div><div class="term-quick">' + ['help', 'about', 'projects', 'skills', 'contact'].map(function (c) { return '<button type="button" data-c="' + c + '">' + c + '</button>'; }).join('') + '</div>' +
        '<label class="term-in"><span class="tp">❯</span><input type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Terminal command" placeholder="type a command…"></label></div>';
      document.body.appendChild(el); T = { el: el, out: $('.term-out', el), inp: $('input', el) };
      el.addEventListener('click', function (e) { if (e.target === el || e.target.closest('.term-x')) closeTerm(); var q = e.target.closest('.term-quick button'); if (q && !busy) termRun(q.dataset.c); else if (e.target.closest('.term-out')) T.inp.focus(); });
      T.inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); if (busy) return; var v = T.inp.value; T.inp.value = ''; termRun(v); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) T.inp.value = hist[--hi]; }
        else if (e.key === 'ArrowDown') { e.preventDefault(); if (hi < hist.length - 1) T.inp.value = hist[++hi]; else { hi = hist.length; T.inp.value = ''; } }
        else if (e.key === 'Tab') {
          e.preventDefault(); var v2 = T.inp.value.toLowerCase(), parts = v2.split(/\s+/);
          if (parts[0] === 'open' && parts.length === 2) { var m = works().filter(function (w) { return w.id.indexOf(parts[1]) === 0; }); if (m.length === 1) T.inp.value = 'open ' + m[0].id; return; }
          var hits = CMDS.filter(function (c) { return c.indexOf(v2) === 0; }); if (hits.length === 1) T.inp.value = hits[0] + ' '; else if (hits.length > 1) termPrint(['<span class="td">' + hits.join('   ') + '</span>']);
        }
      });
      termPrint(['<span class="tk">Promise Captain Zachariah — developer terminal</span>', 'Type <span class="tk">help</span> to see commands, or tap a shortcut below.']);
    }
    T.el.hidden = false; document.body.classList.add('term-open'); T.inp.focus();
  }
  function closeTerm() { if (T && !T.el.hidden) { T.el.hidden = true; document.body.classList.remove('term-open'); } }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-term], #termBtn')) { e.preventDefault(); setTimeout(termOpen, 320); } });
  document.addEventListener('keydown', function (e) {
    var typing = /INPUT|TEXTAREA/.test(e.target.tagName || '');
    if (e.key === 'Escape' && T && !T.el.hidden) { e.stopPropagation(); closeTerm(); return; }
    if ((e.ctrlKey && e.key === '`') || (e.key === '`' && !typing)) { e.preventDefault(); T && !T.el.hidden ? closeTerm() : termOpen(); }
  }, true);

  /* ---------- easter egg: Konami code ---------- */
  var KON = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'], ki = 0;
  function confetti() {
    if (reduce) return; var c = document.createElement('canvas'); c.className = 'confetti'; c.width = window.innerWidth; c.height = window.innerHeight; document.body.appendChild(c); var x = c.getContext('2d');
    var gold = getComputedStyle(document.documentElement).getPropertyValue('--gold').trim() || '#f5b94a', cols = [gold, '#6366f1', '#ffffff', '#34d399'], ps = [];
    for (var i = 0; i < 140; i++) ps.push({ x: c.width / 2, y: c.height * 0.6, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 16 - 5, s: 4 + Math.random() * 5, c: cols[i % 4], r: Math.random() * 6 });
    var t0 = performance.now();
    (function f(now) { var dt = now - t0; x.clearRect(0, 0, c.width, c.height); ps.forEach(function (p) { p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.r += 0.2; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6); x.restore(); }); if (dt < 2600) requestAnimationFrame(f); else c.remove(); })(t0);
  }
  document.addEventListener('keydown', function (e) {
    if (/INPUT|TEXTAREA/.test(e.target.tagName || '')) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; ki = k === KON[ki] ? ki + 1 : (k === KON[0] ? 1 : 0);
    if (ki === KON.length) { ki = 0; confetti(); if (window.pzToast) window.pzToast('Developer mode unlocked ✦ press ` for the terminal'); }
  });

  /* ---------- init (runs on load and after every in-page navigation) ---------- */
  function init() {
    navIndicator(); rail(); splitText(); layoutGrid(); constellation(); world(); hstory();
    if (window.pzHero) { if ($('#heroScene')) window.pzHero.init(); else window.pzHero.dispose(); }
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.chip')) setTimeout(layoutGrid, 30); });
  window.pzExp = { init: init, openTerminal: termOpen, closeTerminal: closeTerm };
  init();
})();
