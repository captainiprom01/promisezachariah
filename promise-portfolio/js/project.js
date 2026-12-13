/* Project detail / case study renderer. */
(function () {
  'use strict';
  var root = document.getElementById('projectRoot');
  if (!root) return;
  var params = new URLSearchParams(location.search);
  var id = params.get('id');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  var STATUS = { live: 'Live', completed: 'Completed', 'in-development': 'In development', prototype: 'Prototype', 'design-concept': 'Design concept' };
  var CASE_LABELS = [
    ['overview', 'Overview'], ['background', 'Background'], ['research', 'Research'],
    ['design', 'Design process'], ['architecture', 'Technical architecture'], ['challenges', 'Challenges'],
    ['outcome', 'Outcome'], ['next', 'Next steps']
  ];

  function notFound() {
    root.innerHTML = '';
    var wrap = el('div', 'wrap');
    wrap.style.padding = 'calc(var(--nav-h) + 80px) 0 100px';
    wrap.appendChild(el('div', 'eyebrow', 'Project'));
    var h = el('h1', null, 'That project could not be found.');
    h.style.fontSize = 'clamp(2rem,5vw,3.4rem)';
    h.style.marginTop = '18px';
    wrap.appendChild(h);
    var p = el('p', 'muted', 'The link may be out of date, or the project was removed. Browse every project instead.');
    p.style.margin = '18px 0 28px';
    wrap.appendChild(p);
    var a = el('a', 'btn btn-primary', 'All projects');
    a.href = '/projects';
    wrap.appendChild(a);
    root.appendChild(wrap);
    document.title = 'Project not found — Promise Captain Zachariah';
    var canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.href = new URL('/projects', location.origin).href;
  }

  function renderVisualArchive(p, main) {
    var all = (p.gallery && p.gallery.collection) || [];
    var albums = [
      { id: 'celebration', title: 'Celebration stories', category: 'Portrait-led graphics', desc: 'Birthday, wedding and anniversary compositions built around people, colour and occasion.', items: [0, 2, 3, 5, 7, 8, 10, 11, 14, 16, 18, 20, 23, 25, 26] },
      { id: 'campaigns', title: 'Campaign & event posters', category: 'Public-facing graphics', desc: 'Bold poster compositions for events, campaigns and moments that need to be seen quickly.', items: [4, 6, 13, 17, 19, 21] },
      { id: 'identity', title: 'Identity & promotion', category: 'Brand communication', desc: 'Identity studies, profile pieces and promotional layouts that give a message a visual system.', items: [1, 9, 12, 15, 22, 24] },
    ];
    var section = el('section', 'visual-archive');
    var head = el('div', 'archive-head');
    var copy = el('div', 'archive-copy');
    copy.appendChild(el('div', 'eyebrow', 'The Visual Archive'));
    copy.appendChild(el('h2', null, 'Graphic design, curated as an exhibition.'));
    copy.appendChild(el('p', null, 'A cinematic collection of supplied graphic work — treated as visual communication, not photography. Explore the albums, then open any piece at full size.'));
    head.appendChild(copy);
    var readout = el('div', 'archive-readout');
    readout.innerHTML = '<span class="mono">ARCHIVE INDEX</span><strong>' + all.length + '</strong><small>graphic works</small>';
    head.appendChild(readout);
    section.appendChild(head);

    var albumGrid = el('div', 'archive-albums');
    var filters = el('div', 'archive-filters');
    var gallery = el('div', 'archive-gallery');
    var galleryHead = el('div', 'archive-gallery-head');
    var galleryTitle = el('h3', null, 'All works');
    var galleryCount = el('span', 'mono', all.length + ' pieces');
    galleryHead.appendChild(galleryTitle); galleryHead.appendChild(galleryCount);
    section.appendChild(albumGrid);
    section.appendChild(filters);
    section.appendChild(galleryHead);
    section.appendChild(gallery);
    var source = el('div', 'archive-source');
    source.innerHTML = '<span class="mono">SOURCE REPOSITORY</span><a href="https://github.com/captainiprom01/Graphic-Designs" target="_blank" rel="noopener noreferrer">Graphic-Designs on GitHub ↗</a>';
    section.appendChild(source);
    main.appendChild(section);

    function renderItems(items) {
      gallery.innerHTML = '';
      items.forEach(function (item, index) {
        var tile = el('article', 'archive-item' + (index % 5 === 0 ? ' archive-item-featured' : ''));
        var button = el('button');
        button.type = 'button';
        button.setAttribute('data-lightbox', 'visual-archive');
        button.setAttribute('data-src', item.src);
        button.setAttribute('data-title', item.title + ' — ' + item.desc);
        var image = el('img');
        image.src = item.src; image.alt = item.title; image.loading = index < 3 ? 'eager' : 'lazy'; image.decoding = 'async';
        button.appendChild(image);
        var meta = el('span', 'archive-item-meta'); meta.textContent = item.title;
        button.appendChild(meta); tile.appendChild(button); gallery.appendChild(tile);
      });
      galleryTitle.textContent = gallery.dataset.title || 'All works';
      galleryCount.textContent = items.length + (items.length === 1 ? ' piece' : ' pieces');
    }

    function selectAlbum(id) {
      var album = albums.find(function (x) { return x.id === id; });
      var items = album ? album.items.map(function (i) { return all[i]; }).filter(Boolean) : all;
      filters.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.album === (album ? id : 'all')); });
      albumGrid.querySelectorAll('button[data-album]').forEach(function (b) { b.classList.toggle('on', b.dataset.album === id); });
      gallery.dataset.title = album ? album.title : 'All works';
      renderItems(items);
    }

    var allFilter = el('button', 'chip on', 'All works · ' + all.length); allFilter.type = 'button'; allFilter.dataset.album = 'all'; filters.appendChild(allFilter);
    allFilter.addEventListener('click', function () { selectAlbum('all'); });
    albums.forEach(function (album) {
      var card = el('button', 'archive-album'); card.type = 'button'; card.dataset.album = album.id;
      var stack = el('span', 'archive-stack');
      album.items.slice(0, 3).forEach(function (index, n) { var im = el('img'); im.src = all[index].src; im.alt = ''; im.loading = 'lazy'; im.style.setProperty('--stack', n); stack.appendChild(im); });
      card.appendChild(stack);
      var info = el('span', 'archive-album-info'); info.innerHTML = '<small>' + album.category + '</small><strong>' + album.title + '</strong><p>' + album.desc + '</p><em>' + album.items.length + ' works · explore ↗</em>'; card.appendChild(info);
      albumGrid.appendChild(card);
      var filter = el('button', 'chip', album.title + ' · ' + album.items.length); filter.type = 'button'; filter.dataset.album = album.id; filters.appendChild(filter);
      function activate() { selectAlbum(album.id); gallery.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      card.addEventListener('click', activate); filter.addEventListener('click', activate);
    });
    selectAlbum('all');
  }

  Promise.all([
    fetch('/api/projects').then(function (r) { return r.json(); }),
    PZ.ready,
  ])
    .then(function (res) {
      var list = (res[0] && res[0].projects) || [];
      var knowledge = res[1] || {};
      var project = id ? list.find(function (p) { return p.id === id; }) : null;
      if (!project && !id) project = list[0];
      if (!project) return notFound();
      render(project, knowledge, list);
    })
    .catch(function () { notFound(); });

  function render(p, knowledge, list) {
    var caseStudy = (knowledge.caseStudies || []).find(function (c) { return c.projectId === p.id; });
    document.title = p.title + ' — Promise Captain Zachariah';
    var desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', p.description || p.title);
    var projectUrl = new URL('/project?id=' + encodeURIComponent(p.id), location.origin).href;
    var canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.href = projectUrl;
    var ogTitle = document.querySelector('meta[property="og:title"]');
    var ogDescription = document.querySelector('meta[property="og:description"]');
    var ogUrl = document.querySelector('meta[property="og:url"]');
    var ogImage = document.querySelector('meta[property="og:image"]');
    if (ogTitle) ogTitle.setAttribute('content', p.title + ' — Promise Captain Zachariah');
    if (ogDescription) ogDescription.setAttribute('content', p.description || p.title);
    if (ogUrl) ogUrl.setAttribute('content', projectUrl);
    if (ogImage && p.image) ogImage.setAttribute('content', new URL('/' + p.image.replace(/^\//, ''), location.origin).href);
    var twitterTitle = document.querySelector('meta[name="twitter:title"]');
    var twitterDescription = document.querySelector('meta[name="twitter:description"]');
    var twitterImage = document.querySelector('meta[name="twitter:image"]');
    if (twitterTitle) twitterTitle.setAttribute('content', p.title + ' — Promise Captain Zachariah');
    if (twitterDescription) twitterDescription.setAttribute('content', p.description || p.title);
    if (twitterImage && p.image) twitterImage.setAttribute('content', new URL('/' + p.image.replace(/^\//, ''), location.origin).href);
    root.innerHTML = '';

    /* hero */
    var hero = el('header', 'project-hero');
    var wrap = el('div', 'wrap');
    var back = el('a', 'back', '← All projects');
    back.href = '/projects';
    wrap.appendChild(back);
    var meta = el('div', 'project-meta');
    meta.appendChild(el('span', 'status ' + (p.status || 'completed'), STATUS[p.status] || p.status));
    meta.appendChild(el('span', 'tag', p.kicker || 'Project'));
    meta.appendChild(el('span', 'tag', p.year || ''));
    wrap.appendChild(meta);
    wrap.appendChild(el('h1', null, p.title));
    if (p.role) wrap.appendChild(el('p', 'project-role', 'Role — ' + p.role));
    var tech = el('div', 'tags');
    (p.tech || []).forEach(function (t) { tech.appendChild(el('span', 'tag', t)); });
    tech.style.marginTop = '18px';
    wrap.appendChild(tech);
    hero.appendChild(wrap);
    root.appendChild(hero);

    /* layout */
    var layout = el('div', 'wrap project-layout');
    var main = el('div', 'project-main');

    var intro = el('div', 'project-block');
    intro.appendChild(el('p', 'lead', p.description));
    if (p.statusNote) intro.appendChild(el('p', 'stack-note', p.statusNote));
    main.appendChild(intro);

    if (p.image) {
      var media = el('div', 'project-media');
      var img = el('img');
      img.src = p.image;
      img.alt = p.title + ' preview';
      img.width = 1280;
      img.height = 800;
      img.decoding = 'async';
      img.loading = 'lazy';
      media.appendChild(img);
      main.appendChild(media);
    }

    if (p.id === 'graphic-designs') renderVisualArchive(p, main);

    if (p.problem) {
      var pb = el('div', 'project-block');
      pb.appendChild(el('h2', null, 'The problem'));
      pb.appendChild(el('p', null, p.problem));
      main.appendChild(pb);
    }
    if (p.solution) {
      var sb = el('div', 'project-block');
      sb.appendChild(el('h2', null, 'The approach'));
      sb.appendChild(el('p', null, p.solution));
      main.appendChild(sb);
    }

    if (caseStudy) {
      var cs = el('div', 'project-block');
      cs.appendChild(el('div', 'eyebrow', 'Case study'));
      cs.appendChild(el('h2', null, caseStudy.title));
      cs.appendChild(el('p', null, caseStudy.summary));
      var sections = el('div', 'case-sections');
      CASE_LABELS.forEach(function (row) {
        var value = caseStudy[row[0]];
        if (!value) return;
        var sec = el('div', 'case-section');
        sec.appendChild(el('h3', null, row[1]));
        sec.appendChild(el('p', null, value));
        sections.appendChild(sec);
      });
      if (caseStudy.stack) {
        var stack = el('div', 'case-section');
        stack.appendChild(el('h3', null, 'Stack'));
        var st = el('div', 'tags');
        caseStudy.stack.forEach(function (t) { st.appendChild(el('span', 'tag', t)); });
        stack.appendChild(st);
        sections.appendChild(stack);
      }
      cs.appendChild(sections);
      main.appendChild(cs);
    }

    if (p.gallery && p.id !== 'graphic-designs') {
      var keys = Object.keys(p.gallery).filter(function (k) { return p.gallery[k] && p.gallery[k].length; });
      if (keys.length) {
        var gal = el('div', 'project-block');
        gal.appendChild(el('h2', null, p.id === 'graphic-designs' ? 'Graphic collection' : 'Screens'));
        var tabs = el('div', 'gallery-tabs');
        var grid = el('div', 'gallery-grid');
        function show(set) {
          tabs.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.set === set); });
          grid.innerHTML = '';
          p.gallery[set].forEach(function (item) {
            var btn = el('button');
            btn.setAttribute('data-lightbox', 'gal-' + p.id);
            btn.setAttribute('data-src', item.src);
            btn.setAttribute('data-title', item.title + ' — ' + item.desc);
            btn.type = 'button';
            var im = el('img');
            im.src = item.src; im.alt = item.title; im.width = 640; im.height = 480; im.decoding = 'async'; im.loading = 'lazy';
            btn.appendChild(im);
            grid.appendChild(btn);
          });
        }
        keys.forEach(function (k) {
          var label = k === 'web' ? 'Desktop · ' + p.gallery[k].length : k === 'mobile' ? 'Mobile · ' + p.gallery[k].length : k === 'collection' ? 'Collection · ' + p.gallery[k].length : k + ' · ' + p.gallery[k].length;
          var b = el('button', 'chip' + (k === keys[0] ? ' on' : ''), label);
          b.type = 'button';
          b.dataset.set = k;
          b.addEventListener('click', function () { show(k); });
          tabs.appendChild(b);
        });
        show(keys[0]);
        gal.appendChild(tabs); gal.appendChild(grid);
        main.appendChild(gal);
      }
    }

    /* aside */
    var aside = el('aside', 'project-aside');
    var statusCard = el('div', 'aside-card');
    statusCard.appendChild(el('h3', null, 'Status'));
    statusCard.appendChild(el('span', 'status ' + (p.status || 'completed'), STATUS[p.status] || p.status));
    if (p.statusNote) {
      var note = el('p', 'muted', p.statusNote);
      note.style.marginTop = '10px';
      statusCard.appendChild(note);
    }
    aside.appendChild(statusCard);

    var roleCard = el('div', 'aside-card');
    roleCard.appendChild(el('h3', null, 'Role'));
    roleCard.appendChild(el('p', 'muted', p.role || 'Project design and build'));
    aside.appendChild(roleCard);

    var stackCard = el('div', 'aside-card');
    stackCard.appendChild(el('h3', null, 'Stack'));
    var stags = el('div', 'tags');
    (p.tech || []).forEach(function (t) { stags.appendChild(el('span', 'tag', t)); });
    stackCard.appendChild(stags);
    aside.appendChild(stackCard);

    if (p.links && p.links.length) {
      var linksCard = el('div', 'aside-card');
      linksCard.appendChild(el('h3', null, 'Links'));
      var links = el('div', 'aside-links');
      p.links.forEach(function (l) {
        var a = el('a');
        a.href = l[1];
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.appendChild(el('span', null, l[0]));
        a.appendChild(el('span', null, '↗'));
        links.appendChild(a);
      });
      linksCard.appendChild(links);
      aside.appendChild(linksCard);
    }

    if (p.playground) {
      var demoCard = el('div', 'aside-card');
      demoCard.appendChild(el('h3', null, 'Interactive demo'));
      demoCard.appendChild(el('p', 'muted', 'Try a simulated, isolated version of this interface in the playground.'));
      var demo = el('a', 'btn btn-primary btn-sm', 'Open demo →');
      demo.href = '/playground?demo=' + encodeURIComponent(p.playground);
      demo.style.marginTop = '12px';
      demoCard.appendChild(demo);
      aside.appendChild(demoCard);
    }

    var ctaCard = el('div', 'aside-card');
    ctaCard.appendChild(el('h3', null, 'Build something similar'));
    ctaCard.appendChild(el('p', 'muted', 'Tell me about the problem you need solved.'));
    var cta = el('a', 'btn btn-sm', 'Start an enquiry →');
    cta.href = '/contact?service=' + encodeURIComponent(p.categories && p.categories[0] ? p.categories[0] : 'web');
    cta.style.marginTop = '12px';
    ctaCard.appendChild(cta);
    aside.appendChild(ctaCard);

    layout.appendChild(main);
    layout.appendChild(aside);
    root.appendChild(layout);

    /* next / previous */
    var index = list.findIndex(function (x) { return x.id === p.id; });
    var navWrap = el('div', 'wrap');
    var nav = el('nav', 'project-nav');
    nav.setAttribute('aria-label', 'Project navigation');
    if (index > 0) {
      var prev = el('a');
      prev.href = '/project?id=' + encodeURIComponent(list[index - 1].id);
      prev.appendChild(el('span', null, '← Previous'));
      prev.appendChild(document.createTextNode(list[index - 1].title));
      nav.appendChild(prev);
    } else {
      var all = el('a');
      all.href = '/projects';
      all.appendChild(el('span', null, 'Index'));
      all.appendChild(document.createTextNode('All projects'));
      nav.appendChild(all);
    }
    if (index > -1 && index < list.length - 1) {
      var next = el('a');
      next.href = '/project?id=' + encodeURIComponent(list[index + 1].id);
      next.style.textAlign = 'right';
      next.appendChild(el('span', null, 'Next →'));
      next.appendChild(document.createTextNode(list[index + 1].title));
      nav.appendChild(next);
    }
    navWrap.appendChild(nav);
    root.appendChild(navWrap);

    if (window.PZ) PZ.track('project_view', { projectId: p.id });
  }
})();
