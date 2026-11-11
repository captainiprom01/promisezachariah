/* Home page: timeline, constellation, services, featured work, command center. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var projects = [];

  var ICONS = {
    globe: '<circle cx="12" cy="12" r="7.5"/><path d="M4.5 12h15M12 4.5c2.6 2.4 2.6 12.6 0 15M12 4.5c-2.6 2.4-2.6 12.6 0 15"/>',
    layers: '<path d="m12 4 8 4.5-8 4.5-8-4.5L12 4Z"/><path d="m4 12.5 8 4.5 8-4.5M4 16.5l8 4.5 8-4.5"/>',
    pen: '<path d="m4 20 4.5-1 9-9a2.1 2.1 0 0 0-3-3l-9 9L4 20Z"/><path d="m13.5 7.5 3 3"/>',
    phone: '<rect x="7" y="3.5" width="10" height="17" rx="2"/><path d="M11 17.5h2"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.4 2.4M15.6 15.6 18 18M18 6l-2.4 2.4M8.4 15.6 6 18"/><circle cx="12" cy="12" r="2.6"/>',
    shield: '<path d="M12 3.5 18 6v5.2c0 3.9-2.6 6.6-6 8-3.4-1.4-6-4.1-6-8V6l6-2.5Z"/><path d="m9.4 12 1.8 1.8 3.4-3.8"/>',
    network: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="18" r="2"/><path d="M12 7v4M12 11 6.5 16.3M12 11l5.5 5.3"/>',
    palette: '<path d="M12 20a8 8 0 1 1 8-8c0 2.4-1.8 3.3-3.3 3.3H15c-1 0-1.8.8-1.8 1.8 0 .5.2 1 .5 1.4.2.3.3.7.3 1 0 .3-.3.5-1 .5Z"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="10" r="1"/>',
    camera: '<path d="M4 8.5h3l1.5-2h7L17 8.5h3v10H4v-10Z"/><circle cx="12" cy="13" r="3.2"/>',
  };
  function svg(paths, size) {
    var s = '<svg viewBox="0 0 24 24" width="' + (size || 20) + '" height="' + (size || 20) + '" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
    return s;
  }

  function statusLabel(status) {
    return { live: 'Live', completed: 'Completed', 'in-development': 'In development', prototype: 'Prototype', 'design-concept': 'Design concept' }[status] || status || 'Project';
  }

  PZ.ready.then(function (k) {
    renderTimeline(k.timeline || []);
    renderServices(k.services || []);
    renderProcess(k.process || []);
    fillCommandCenter(k.commandCenter || {});
    return fetch('/api/projects')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        projects = d.projects || [];
      })
      .catch(function () {
        var host = $('#featuredProjects');
        if (host) host.innerHTML = '<div class="empty-state"><b>Project data is unavailable</b>The portfolio database is not responding. Browse again shortly or open the projects page.</div>';
      })
      .then(function () {
        if ($('#constStage')) renderConstellation(k.skills || []);
        renderCasePreview(k.caseStudies || []);
        renderFeatured(projects);
      });
  });

  /* ---------------- timeline ---------------- */
  function renderTimeline(items) {
    var host = $('#timeline');
    if (!host) return;
    host.innerHTML = '';
    items.forEach(function (item, i) {
      var wrap = el('div', 'tl-item' + (i === 0 ? ' open' : ''));
      var head = el('button', 'tl-head');
      head.type = 'button';
      head.setAttribute('aria-expanded', i === 0 ? 'true' : 'false');
      var period = el('span', 'period', item.period);
      var title = el('h3', null, item.title);
      var plus = el('span', 'plus', '+');
      head.appendChild(period); head.appendChild(title); head.appendChild(plus);
      var body = el('div', 'tl-body');
      var inner = el('div', 'tl-body-inner');
      inner.appendChild(el('p', null, item.body));
      if (item.tags && item.tags.length) {
        var tags = el('div', 'tags');
        item.tags.forEach(function (t) { tags.appendChild(el('span', 'tag', t)); });
        inner.appendChild(tags);
      }
      body.appendChild(inner);
      wrap.appendChild(head); wrap.appendChild(body);
      head.addEventListener('click', function () {
        var open = wrap.classList.toggle('open');
        head.setAttribute('aria-expanded', String(open));
      });
      host.appendChild(wrap);
    });
  }

  /* ---------------- constellation ---------------- */
  var constState = { items: [], active: 'dev', nodes: [], paths: [], stage: null, canvas: null, raf: 0, visible: true };

  function renderConstellation(skills) {
    var stage = $('#constStage');
    var nodeHost = $('#constNodes');
    var panel = $('#constPanel');
    if (!stage || !nodeHost || !panel) return;
    constState.stage = stage;
    constState.canvas = $('#constCanvas');
    constState.items = skills;

    var projectMap = {};
    projects.forEach(function (p) { projectMap[p.id] = p; });

    var catPositions = [];
    var total = skills.length;
    skills.forEach(function (skill, i) {
      var angle = -Math.PI / 2 + (i * 2 * Math.PI) / total;
      catPositions.push({ x: 50 + Math.cos(angle) * 31, y: 50 + Math.sin(angle) * 30, skill: skill, angle: angle });
    });

    // project nodes sit outside the categories
    var projIds = [];
    skills.forEach(function (s) { (s.projects || []).forEach(function (id) { if (projIds.indexOf(id) < 0) projIds.push(id); }); });
    projIds = projIds.slice(0, 11);
    var projPositions = projIds.map(function (id, i) {
      var angle = -Math.PI / 2 + ((i + 0.5) * 2 * Math.PI) / projIds.length;
      return { x: 50 + Math.cos(angle) * 45, y: 50 + Math.sin(angle) * 44, id: id };
    });

    constState.paths = [];
    catPositions.forEach(function (c) {
      (c.skill.projects || []).forEach(function (pid) {
        var target = projPositions.find(function (p) { return p.id === pid; });
        if (target) constState.paths.push({ from: c, to: target, cat: c.skill.id });
      });
    });

    nodeHost.innerHTML = '';
    catPositions.forEach(function (c) {
      var b = el('button', 'const-node');
      b.type = 'button';
      b.style.left = c.x + '%';
      b.style.top = c.y + '%';
      b.setAttribute('data-skill', c.skill.id);
      b.setAttribute('aria-label', c.skill.name + ' — ' + c.skill.description);
      var orb = el('span', 'orb', (c.skill.short || c.skill.name).slice(0, 2).toUpperCase());
      var lbl = el('span', 'lbl', c.skill.short || c.skill.name);
      b.appendChild(orb); b.appendChild(lbl);
      b.addEventListener('click', function () { selectSkill(c.skill.id); });
      b.addEventListener('focus', function () { selectSkill(c.skill.id); });
      nodeHost.appendChild(b);
      constState.nodes.push({ el: b, pos: c });
    });

    projPositions.forEach(function (p) {
      var project = projectMap[p.id];
      if (!project) return;
      var b = el('button', 'const-node project');
      b.type = 'button';
      b.style.left = p.x + '%';
      b.style.top = p.y + '%';
      b.title = project.title;
      b.setAttribute('aria-label', 'Project: ' + project.title);
      var orb = el('span', 'orb', project.title.slice(0, 2).toUpperCase());
      b.appendChild(orb);
      b.addEventListener('click', function () { location.href = '/project?id=' + encodeURIComponent(project.id); });
      nodeHost.appendChild(b);
      p.el = b;
    });

    selectSkill('dev');

    var resize = function () { sizeConst(); drawConst(performance.now()); };
    window.addEventListener('resize', resize);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        constState.visible = entries[0].isIntersecting;
        if (constState.visible && !constState.raf) loopConst();
      }, { threshold: 0.05 }).observe(stage);
    }
    sizeConst();
    loopConst();
  }

  function sizeConst() {
    var c = constState.canvas, stage = constState.stage;
    if (!c || !stage) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(stage.clientWidth * dpr);
    c.height = Math.round(stage.clientHeight * dpr);
    c.style.width = '100%';
    c.style.height = '100%';
    var ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawConst(time) {
    var c = constState.canvas, stage = constState.stage;
    if (!c || !stage) return;
    var ctx = c.getContext('2d');
    var w = stage.clientWidth, h = stage.clientHeight;
    ctx.clearRect(0, 0, w, h);
    var accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#6ee7d0';
    var active = constState.active;

    constState.paths.forEach(function (p, i) {
      var on = p.cat === active;
      ctx.beginPath();
      ctx.moveTo((p.from.x / 100) * w, (p.from.y / 100) * h);
      ctx.lineTo((p.to.x / 100) * w, (p.to.y / 100) * h);
      ctx.strokeStyle = accent;
      var pulse = reduce ? 0.14 : 0.06 + 0.06 * Math.sin(time / 900 + i);
      ctx.globalAlpha = on ? 0.42 : pulse;
      ctx.lineWidth = on ? 1.3 : 0.8;
      ctx.stroke();
    });

    // centre node
    ctx.globalAlpha = 1;
    var cx = w / 2, cy = h / 2;
    var grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 34);
    grad.addColorStop(0, 'rgba(110,231,208,0.3)');
    grad.addColorStop(1, 'rgba(110,231,208,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  function loopConst() {
    if (!constState.canvas) return;
    drawConst(performance.now());
    if (!constState.visible && !reduce) { constState.raf = 0; return; }
    if (reduce) { constState.raf = 0; return; }
    constState.raf = requestAnimationFrame(loopConst);
  }

  function selectSkill(id) {
    constState.active = id;
    $$('.const-node[data-skill]', $('#constNodes')).forEach(function (n) {
      var on = n.getAttribute('data-skill') === id;
      n.classList.toggle('on', on);
      n.setAttribute('aria-pressed', String(on));
    });
    var skill = constState.items.find(function (s) { return s.id === id; });
    var panel = $('#constPanel');
    if (!skill || !panel) return;
    panel.innerHTML = '';
    panel.appendChild(el('div', 'eyebrow no-line', 'Skill area'));
    panel.appendChild(el('h3', null, skill.name));
    if (skill.status) {
      var st = el('span', 'status in-development', skill.status);
      st.style.marginTop = '12px';
      st.style.display = 'inline-flex';
      panel.appendChild(st);
    }
    panel.appendChild(el('p', 'cp-desc', skill.description));

    var tools = el('div', 'cp-block');
    tools.appendChild(el('h4', null, 'Tools & technologies'));
    var tags = el('div', 'tags');
    (skill.tools || []).forEach(function (t) { tags.appendChild(el('span', 'tag', t)); });
    tools.appendChild(tags);
    panel.appendChild(tools);

    var app = el('div', 'cp-block');
    app.appendChild(el('h4', null, 'How I use it'));
    app.appendChild(el('p', 'cp-desc', skill.application));
    panel.appendChild(app);
    if (skill.note) {
      var note = el('p', 'stack-note', skill.note);
      panel.appendChild(note);
    }

    var links = el('div', 'cp-links');
    (skill.projects || []).slice(0, 5).forEach(function (pid) {
      var p = projects.find(function (x) { return x.id === pid; });
      if (!p) return;
      var a = el('a', null, p.title + ' ↗');
      a.href = '/project?id=' + encodeURIComponent(pid);
      links.appendChild(a);
    });
    if (!links.children.length) {
      var a = el('a', null, 'See all projects →');
      a.href = '/projects';
      links.appendChild(a);
    }
    panel.appendChild(links);
    drawConst(performance.now());
  }

  /* ---------------- services ---------------- */
  function renderServices(services) {
    var host = $('#serviceGrid');
    if (!host) return;
    host.innerHTML = '';
    services.forEach(function (s) {
      var card = el('button', 'service-card');
      card.type = 'button';
      card.setAttribute('aria-haspopup', 'dialog');
      var icon = el('span', 's-icon');
      icon.innerHTML = svg(ICONS[s.icon] || ICONS.layers);
      card.appendChild(icon);
      card.appendChild(el('span', 's-kicker', s.kicker));
      card.appendChild(el('h3', null, s.title));
      card.appendChild(el('p', null, s.blurb));
      if (s.note) {
        var n = el('p', 'mono', s.note);
        n.style.fontSize = '10px';
        n.style.color = 'var(--warn)';
        card.appendChild(n);
      }
      card.appendChild(el('span', 's-more', 'Capabilities →'));
      card.addEventListener('click', function () { openService(s); });
      host.appendChild(card);
    });
  }

  function openService(s) {
    var overlay = el('div', 'modal open');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', s.title);
    var box = el('div', 'modal-box');
    var close = el('button', 'icon-btn modal-close', '×');
    close.setAttribute('aria-label', 'Close service details');
    var body = el('div', 'modal-body');
    body.appendChild(el('span', 'eyebrow', s.kicker));
    body.appendChild(el('h3', null, s.title));
    body.appendChild(el('p', null, s.blurb));
    var caps = el('div', 'cp-block');
    caps.appendChild(el('h4', 'section-kicker', 'Capabilities'));
    var tags = el('div', 'tags');
    (s.capabilities || []).forEach(function (c) { tags.appendChild(el('span', 'tag', c)); });
    caps.appendChild(tags);
    body.appendChild(caps);
    var tech = el('div', 'cp-block');
    tech.appendChild(el('h4', 'section-kicker', 'Technologies'));
    var tt = el('div', 'tags');
    (s.tech || []).forEach(function (c) { tt.appendChild(el('span', 'tag', c)); });
    tech.appendChild(tt);
    body.appendChild(tech);
    if (s.note) body.appendChild(el('p', 'stack-note', s.note));
    var rel = el('div', 'cp-block');
    rel.appendChild(el('h4', 'section-kicker', 'Related work'));
    var links = el('div', 'cp-links');
    (s.projects || []).forEach(function (pid) {
      var p = projects.find(function (x) { return x.id === pid; });
      if (!p) return;
      var a = el('a', null, p.title + ' →');
      a.href = '/project?id=' + encodeURIComponent(pid);
      links.appendChild(a);
    });
    if (!links.children.length) links.appendChild(el('span', 'muted', 'No public project yet in this area.'));
    rel.appendChild(links);
    body.appendChild(rel);
    var actions = el('div', 'btn-row');
    actions.style.marginTop = '26px';
    var cta = el('a', 'btn btn-primary', 'Discuss this service');
    cta.href = '/contact?service=' + encodeURIComponent(s.id);
    var all = el('a', 'btn', 'All services');
    all.href = '/services';
    actions.appendChild(cta); actions.appendChild(all);
    body.appendChild(actions);
    box.appendChild(close); box.appendChild(body);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
    document.body.classList.add('modal-open');
    close.focus();
    function shut() { overlay.remove(); document.body.classList.remove('modal-open'); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') shut(); }
    document.addEventListener('keydown', onKey);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) shut(); });
    close.addEventListener('click', shut);
  }

  /* ---------------- featured projects ---------------- */
  function renderFeatured(list) {
    var host = $('#featuredProjects');
    if (!host) return;
    var featured = list.filter(function (p) { return p.featured; }).slice(0, 3);
    if (!featured.length) featured = list.slice(0, 3);
    host.innerHTML = '';
    featured.forEach(function (p, i) {
      var card = el('article', 'project-card' + (i < 2 ? ' wide' : ''));
      card.setAttribute('data-tilt', '');
      card.style.position = 'relative';

      var media = el('div', 'pc-media');
      if (p.image) {
        var img = el('img');
        img.src = p.image;
        img.alt = p.title + ' preview';
        img.loading = 'lazy';
        img.width = 640; img.height = 400;
        media.appendChild(img);
      } else {
        var fb = el('div', 'pc-fallback');
        fb.innerHTML = '<span class="pc-init">' + p.title.slice(0, 2).toUpperCase() + '</span>';
        media.appendChild(fb);
      }
      var index = el('span', 'pc-index', String(i + 1).padStart(2, '0') + ' / ' + String(featured.length).padStart(2, '0'));
      var status = el('span', 'pc-status status ' + (p.status || 'completed'), statusLabel(p.status));
      media.appendChild(index); media.appendChild(status);
      card.appendChild(media);

      var body = el('div', 'pc-body');
      body.appendChild(el('span', 'pc-kicker', p.kicker));
      var h3 = el('h3');
      var a = el('a', null, p.title);
      a.href = '/project?id=' + encodeURIComponent(p.id);
      h3.appendChild(a);
      body.appendChild(h3);
      body.appendChild(el('p', null, p.description));
      var tags = el('div', 'tags');
      (p.tech || []).slice(0, 4).forEach(function (t) { tags.appendChild(el('span', 'tag', t)); });
      body.appendChild(tags);
      var foot = el('div', 'pc-foot');
      foot.appendChild(el('span', 'mono', p.year || ''));
      var arrow = el('span', 'pc-arrow', '↗');
      foot.appendChild(arrow);
      body.appendChild(foot);
      card.appendChild(body);
      host.appendChild(card);
    });
  }

  /* ---------------- command center ---------------- */
  function fillCommandCenter(cc) {
    var lists = { '#cmdBuilding': cc.building, '#cmdLearning': cc.learning, '#cmdTools': cc.tools };
    Object.keys(lists).forEach(function (sel) {
      var host = $(sel);
      if (!host || !lists[sel]) return;
      host.innerHTML = '';
      lists[sel].forEach(function (item) { host.appendChild(el('li', null, item)); });
    });
    loadGithub();
  }

  function loadGithub() {
    var host = $('#githubList');
    if (!host) return;
    fetch('/api/github')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.ok || !d.repos) throw new Error('unavailable');
        if (!d.repos.length) {
          host.innerHTML = '<p class="gh-empty">No public repositories listed yet.</p>';
          return;
        }
        host.innerHTML = '';
        d.repos.forEach(function (repo) {
          var row = el('div', 'gh-item');
          var a = el('a', null, repo.name);
          a.href = repo.url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          var meta = el('span', 'gh-meta', (repo.language || 'code') + (repo.pushedAt ? ' · ' + ago(repo.pushedAt) : ''));
          row.appendChild(a); row.appendChild(meta);
          host.appendChild(row);
        });
        var note = el('p', 'gh-empty', 'Live from GitHub' + (d.stale ? ' — showing the last cached result' : '') + '.');
        note.style.fontSize = '10px';
        host.appendChild(note);
      })
      .catch(function () {
        host.innerHTML = '<p class="gh-empty">GitHub is unavailable right now. <a href="https://github.com/captainiprom01" target="_blank" rel="noopener noreferrer" style="color:var(--accent)">Open the profile ↗</a></p>';
      });
  }

  function ago(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (!isFinite(s)) return '';
    if (s < 3600) return Math.max(1, Math.round(s / 60)) + 'm ago';
    if (s < 86400) return Math.round(s / 3600) + 'h ago';
    if (s < 2592000) return Math.round(s / 86400) + 'd ago';
    return Math.round(s / 2592000) + 'mo ago';
  }

  /* ---------------- process ---------------- */
  function renderProcess(items) {
    var host = $('#processList');
    if (!host) return;
    host.innerHTML = '';
    items.forEach(function (p) {
      var row = el('div', 'process-row');
      row.appendChild(el('div', 'p-num', p.step));
      var mid = el('div');
      mid.appendChild(el('h3', null, p.title));
      mid.appendChild(el('div', 'p-mode', p.mode));
      row.appendChild(mid);
      row.appendChild(el('p', null, p.body));
      host.appendChild(row);
    });
  }

  /* ---------------- case preview ---------------- */
  function renderCasePreview(cases) {
    var host = $('#casePreview');
    if (!host) return;
    host.innerHTML = '';
    cases.slice(0, 3).forEach(function (c, i) {
      var project = projects.find(function (p) { return p.id === c.projectId; });
      var card = el('a', 'case-card');
      card.href = '/project?id=' + encodeURIComponent(c.projectId);
      var media = el('div', 'cc-media');
      if (project && project.image) {
        var img = el('img');
        img.src = project.image;
        img.alt = c.title;
        img.loading = 'lazy';
        media.appendChild(img);
      } else {
        media.innerHTML = '<span class="cc-glyph">' + (project ? project.title.slice(0, 1) : 'P') + '</span>';
      }
      var body = el('div', 'cc-body');
      body.appendChild(el('span', 'case-index-num mono', 'CASE STUDY 0' + (i + 1)));
      body.appendChild(el('h3', null, c.title));
      body.appendChild(el('p', null, c.summary));
      var foot = el('div', 'cc-links');
      var tags = el('div', 'tags');
      (c.stack || []).slice(0, 3).forEach(function (t) { tags.appendChild(el('span', 'tag', t)); });
      foot.appendChild(tags);
      foot.appendChild(el('span', 'cc-num', 'Read →'));
      body.appendChild(foot);
      card.appendChild(media); card.appendChild(body);
      host.appendChild(card);
    });
  }

  /* ---------------- aggregate visits ---------------- */
  fetch('/api/analytics/summary')
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (!d.ok || !d.totals || !d.totals.pageviews) return;
      var host = $('#visitCount');
      if (!host) return;
      host.hidden = false;
      host.textContent = d.totals.pageviews.toLocaleString() + ' page views · aggregate';
    })
    .catch(function () {});
})();
