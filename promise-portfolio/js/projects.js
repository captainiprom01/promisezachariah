/* Projects index: fetch, filter, search, sort, render. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var grid = $('#projectGrid');
  var empty = $('#projectEmpty');
  var count = $('#resultCount');
  var search = $('#projectSearch');
  var sort = $('#projectSort');
  var chips = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
  if (!grid) return;

  var all = [];
  var loaded = false;
  var filter = 'all';
  var query = '';
  var order = 'featured';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  var STATUS = { live: 'Live', completed: 'Completed', 'in-development': 'In development', prototype: 'Prototype', 'design-concept': 'Design concept' };
  var LABELS = { all: 'All work', web: 'Web applications', mobile: 'Mobile applications', design: 'UI/UX design', 'ai-iot': 'AI & IoT', fintech: 'Fintech', creative: 'Creative', motion: 'Motion graphics', infrastructure: 'Infrastructure & security' };

  fetch('/api/projects')
    .then(function (r) { if (!r.ok) throw new Error('projects ' + r.status); return r.json(); })
    .then(function (d) {
      all = d.projects || [];
      loaded = true;
      updateCounts();
      render();
      var params = new URLSearchParams(location.search);
      var f = params.get('category') || params.get('filter');
      if (f) applyFilter(f);
      var q = params.get('q');
      if (q) { search.value = q; query = q.toLowerCase(); render(); }
    })
    .catch(function () {
      count.textContent = 'Project data unavailable';
      grid.innerHTML = '<div class="empty-state"><b>Could not load projects</b>The project database is not responding right now. Please try again shortly.</div>';
    });

  function updateCounts() {
    document.querySelectorAll('[data-count-for]').forEach(function (c) {
      var key = c.getAttribute('data-count-for');
      c.textContent = String(key === 'all' ? all.length : all.filter(function (p) { return (p.categories || []).indexOf(key) > -1; }).length);
    });
  }

  function applyFilter(f) {
    var valid = Object.keys(LABELS);
    if (valid.indexOf(f) < 0) f = 'all';
    filter = f;
    chips.forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-filter') === f); });
    render();
  }

  function matches(p) {
    if (filter !== 'all' && (p.categories || []).indexOf(filter) < 0) return false;
    if (!query) return true;
    var hay = [p.title, p.kicker, p.description, p.problem, p.solution, p.role].concat(p.tech || [], p.categories || []).join(' ').toLowerCase();
    return query.split(/\s+/).every(function (w) { return hay.indexOf(w) > -1; });
  }

  function render() {
    if (!loaded) return;
    var list = all.filter(matches);
    if (order === 'az') list.sort(function (a, b) { return a.title.localeCompare(b.title); });
    else if (order === 'newest') list.sort(function (a, b) { return String(b.year || '').localeCompare(String(a.year || '')); });
    else list.sort(function (a, b) { return Number(b.featured) - Number(a.featured); });

    grid.innerHTML = '';
    count.textContent = list.length + (list.length === 1 ? ' project' : ' projects') + (filter !== 'all' ? ' · ' + LABELS[filter] : '');
    empty.hidden = list.length > 0;

    list.forEach(function (p, i) {
      var card = el('article', 'project-card' + (i % 5 === 0 && list.length > 2 ? ' wide' : ''));
      card.setAttribute('data-tilt', '');
      card.setAttribute('data-status', p.status || '');
      var media = el('div', 'pc-media');
      if (p.video) {
        var video = el('video');
        video.src = p.video; video.poster = p.videoPoster || p.image || ''; video.muted = true; video.loop = true; video.autoplay = true; video.playsInline = true; video.preload = 'metadata';
        video.setAttribute('aria-label', p.title + ' motion preview');
        media.appendChild(video);
      } else if (p.image) {
        var img = el('img');
        img.src = p.image; img.alt = p.title + ' preview'; img.loading = 'lazy';
        img.width = 640; img.height = 400;
        media.appendChild(img);
      } else {
        var fb = el('div', 'pc-fallback');
        fb.innerHTML = '<span class="pc-init">' + p.title.slice(0, 2).toUpperCase() + '</span>';
        media.appendChild(fb);
      }
      media.appendChild(el('span', 'pc-index', String(all.indexOf(p) + 1).padStart(2, '0') + ' / ' + String(all.length).padStart(2, '0')));
      media.appendChild(el('span', 'pc-status status ' + (p.status || 'completed'), STATUS[p.status] || p.status));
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
      var note = p.playground ? el('span', 'mono', 'Interactive demo') : el('span', 'mono', p.year || '');
      foot.appendChild(note);
      foot.appendChild(el('span', 'pc-arrow', '↗'));
      body.appendChild(foot);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  chips.forEach(function (c) {
    c.addEventListener('click', function () { applyFilter(c.getAttribute('data-filter')); });
  });
  var t;
  search.addEventListener('input', function () {
    clearTimeout(t);
    t = setTimeout(function () { query = search.value.trim().toLowerCase(); render(); }, 120);
  });
  sort.addEventListener('change', function () { order = sort.value; render(); });
})();
